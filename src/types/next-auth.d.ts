import NextAuth from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      cfHandle?: string | null;
      cfRating?: number | null;
    };
  }

  interface User {
    cfHandle?: string | null;
    cfRating?: number | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    cfHandle?: string | null;
    cfRating?: number | null;
  }
}
