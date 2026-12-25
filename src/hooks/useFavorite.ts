import { createContext, useContext } from "react";

export type Favorites = {
  uid?: string;
  ids: string[];
  loading: boolean;
  error: boolean;
  retry: () => void;
  setFavorite: (id: string, saved: boolean) => Promise<boolean>;
};

export const FavoritesContext = createContext<Favorites>({
  ids: [], loading: false, error: false, retry: () => {},
  setFavorite: async () => false,
});

export const useFavorites = () => useContext(FavoritesContext);
export const useSavedIds = () => useFavorites().ids;

export default function useFavorite(id: string) {
  const { ids, setFavorite } = useFavorites();
  const saved = ids.includes(id);
  return { saved, toggleSaved: () => setFavorite(id, !saved) };
}
