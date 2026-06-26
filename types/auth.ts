export type AuthContext = {
  userId: string;
  sessionId: string | null;
};

export type AuthSession = {
  isAuthenticated: true;
  context: AuthContext;
};

export type AuthGuest = {
  isAuthenticated: false;
  context: null;
};

export type AuthState = AuthSession | AuthGuest;
