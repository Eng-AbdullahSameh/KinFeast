export interface RecipeView {
  id: string;
  recipe_id: string;
  user_id: string | null;
  visitor_key: string | null;
  viewed_at: string;
}
