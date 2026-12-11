import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionForUser, findUserByEmail, verifyPassword } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Email atau kata sandi tidak valid" },
        { status: 400 }
      );
    }

    const userRecord = await findUserByEmail(parsed.data.email);
    if (!userRecord || !verifyPassword(parsed.data.password, userRecord.passwordHash)) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    await createSessionForUser(userRecord.id);

    return NextResponse.json({
      user: {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        createdAt: userRecord.createdAt,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal masuk ke akun" },
      { status: 500 }
    );
  }
}
