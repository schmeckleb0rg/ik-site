import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "Password",
      credentials: {
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const sitePassword = process.env.SITE_PASSWORD;
        if (!sitePassword) {
          throw new Error("SITE_PASSWORD environment variable is not set");
        }
        if (credentials?.password === sitePassword) {
          return { id: "1", name: "Ian", email: "admin@iankorer.com" };
        }
        return null;
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
});
