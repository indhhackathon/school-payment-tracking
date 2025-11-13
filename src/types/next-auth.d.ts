import 'next-auth'

declare module 'next-auth' {
  interface User {
    id: string
    email: string
    name: string
    role: string
    schoolId: string
    schoolName: string
  }

  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: string
      schoolId: string
      schoolName: string
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: string
    schoolId: string
    schoolName: string
  }
}
