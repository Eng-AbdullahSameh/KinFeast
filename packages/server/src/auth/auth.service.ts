import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { isMailConfigured } from "../mail/mail.service.js";
import { normalizeCountry } from "../lib/country.js";
import type { RegisterInput, LoginInput } from "./auth.types.js";
import { parseEmployerProfile } from "../careers/careers.service.js";
export const registerUser = async (input: RegisterInput) => {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const role = input.role ?? "user";
  const marketingSourceId = String(input.marketingSourceId ?? "").trim();
  const marketingOtherDetails =
    input.marketingOtherDetails?.trim() || null;
  if (!marketingSourceId) {
    throw new Error("MARKETING_SOURCE_INVALID");
  }
  if (marketingOtherDetails && marketingOtherDetails.length > 255) {
    throw new Error("MARKETING_OTHER_DETAILS_TOO_LONG");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const marketingSourceResult = await client.query(
      `
        SELECT
          id,
          source_key,
          is_active
        FROM marketing_sources
        WHERE id = $1
        FOR SHARE
      `,
      [marketingSourceId],
    );
    if (marketingSourceResult.rows.length === 0) {
      throw new Error("MARKETING_SOURCE_INVALID");
    }
    const marketingSource = marketingSourceResult.rows[0];
    if (!marketingSource.is_active) {
      throw new Error("MARKETING_SOURCE_INVALID");
    }
    if (
      marketingSource.source_key === "other" &&
      !marketingOtherDetails
    ) {
      throw new Error("MARKETING_OTHER_DETAILS_REQUIRED");
    }
    const existingUser = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [email],
    );
    if (existingUser.rows.length > 0) {
      throw new Error("EMAIL_ALREADY_EXISTS");
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const userResult = await client.query(
      `
        INSERT INTO users (
          name,
          email,
          password_hash,
          role,
          country
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING
          id,
          name,
          email,
          role,
          bio,
          profile_image,
          country,
          created_at
      `,
      [name, email, passwordHash, role, normalizeCountry(input.country)],
    );
    const user = userResult.rows[0];
    if (role === "employer") {
      const p = parseEmployerProfile(input.employer ?? {});
      await client.query(
        `INSERT INTO employer_profiles
           (user_id, org_name, org_type, city, country, website, description)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [user.id, p.orgName, p.orgType, p.city, p.country, p.website, p.description],
      );
    }
    await client.query(
      `
        INSERT INTO marketing_attributions (
          user_id,
          source_id,
          other_details
        )
        VALUES ($1, $2, $3)
      `,
      [user.id, marketingSource.id, marketingOtherDetails],
    );
    await client.query("COMMIT");
    return user;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
export const loginUser = async (input: LoginInput) => {
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        email,
        password_hash,
        role,
        bio,
        profile_image,
        created_at,
        deletion_requested_at,
        email_verified_at
      FROM users
      WHERE email = $1
    `,
    [email],
  );
  if (result.rows.length === 0) {
    throw new Error("INVALID_CREDENTIALS");
  }
  const user = result.rows[0];
  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) {
    throw new Error("INVALID_CREDENTIALS");
  }
  if (user.deletion_requested_at) {
    throw new Error("ACCOUNT_SCHEDULED_FOR_DELETION");
  }
  if (!user.email_verified_at && isMailConfigured()) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET_MISSING");
  }
  const token = jwt.sign(
    {
      userId: user.id,
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: "7d",
    },
  );
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      bio: user.bio,
      profile_image: user.profile_image,
      created_at: user.created_at,
    },
  };
};
export const getUserById = async (userId: string) => {
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        email,
        role,
        bio,
        profile_image,
        country,
        created_at
      FROM users
      WHERE id = $1
    `,
    [userId],
  );
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows[0];
};

export interface UpdateProfileInput {
  name?: string;
  bio?: string | null;
  profile_image?: string | null;
  country?: string | null;
  currentPassword?: string;
  newPassword?: string;
}

export const updateUserProfile = async (
  userId: string,
  input: UpdateProfileInput,
) => {
  const existing = await pool.query(
    `
      SELECT
        id,
        name,
        email,
        password_hash,
        role,
        bio,
        profile_image,
        created_at
      FROM users
      WHERE id = $1
    `,
    [userId],
  );

  if (existing.rows.length === 0) {
    throw new Error("USER_NOT_FOUND");
  }

  const currentUser = existing.rows[0];

  const name =
    input.name === undefined ? undefined : String(input.name).trim();

  if (name !== undefined && (name.length < 2 || name.length > 80)) {
    throw new Error("NAME_INVALID");
  }

  const bio =
    input.bio === undefined
      ? undefined
      : input.bio === null
        ? ""
        : String(input.bio).trim();

  if (bio !== undefined && bio.length > 500) {
    throw new Error("BIO_TOO_LONG");
  }

  const profileImage =
    input.profile_image === undefined
      ? undefined
      : input.profile_image === null
        ? ""
        : String(input.profile_image).trim();

  if (profileImage !== undefined && profileImage.length > 500) {
    throw new Error("PROFILE_IMAGE_INVALID");
  }

  const country =
    input.country === undefined
      ? undefined
      : normalizeCountry(input.country ?? "");

  let passwordHash: string | null = null;

  if (input.newPassword !== undefined) {
    const currentPassword =
      typeof input.currentPassword === "string"
        ? input.currentPassword
        : "";

    if (!currentPassword) {
      throw new Error("CURRENT_PASSWORD_REQUIRED");
    }

    if (
      typeof input.newPassword !== "string" ||
      input.newPassword.length < 8
    ) {
      throw new Error("NEW_PASSWORD_TOO_SHORT");
    }

    const matches = await bcrypt.compare(
      currentPassword,
      currentUser.password_hash,
    );

    if (!matches) {
      throw new Error("CURRENT_PASSWORD_INVALID");
    }

    passwordHash = await bcrypt.hash(input.newPassword, 12);
  }

  const result = await pool.query(
    `
      UPDATE users
      SET
        name = CASE WHEN $1::boolean THEN $2 ELSE name END,
        bio = CASE WHEN $3::boolean THEN $4 ELSE bio END,
        profile_image = CASE WHEN $5::boolean THEN $6 ELSE profile_image END,
        country = CASE WHEN $9::boolean THEN $10 ELSE country END,
        password_hash = COALESCE($7, password_hash)
      WHERE id = $8
      RETURNING
        id,
        name,
        email,
        role,
        bio,
        profile_image,
        country,
        created_at
    `,
    [
      name !== undefined,
      name ?? null,
      bio !== undefined,
      bio ? bio : null,
      profileImage !== undefined,
      profileImage ? profileImage : null,
      passwordHash,
      userId,
      country !== undefined,
      country ?? null,
    ],
  );

  return result.rows[0];
};
