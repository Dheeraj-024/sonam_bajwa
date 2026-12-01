import { createContext, useContext } from "react";

// Shared user state: watchlist ids and like/dislike reactions.
export const WatchlistCtx = createContext({ ids: [], toggle: () => {}, reactions: {}, react: () => {} });
export const useWatchlist = () => useContext(WatchlistCtx);
