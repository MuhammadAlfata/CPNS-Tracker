import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionForUser, createUser } from "@/lib/auth/session";
import { createEmptyDatabase } from "@/lib/seed";
import { writeDatabase } from "@/lib/storage/server-db";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80, "Nama terlalu panjang"),
  email: z.string().trim().email("Format email tidak valid"),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter")
    .max(128, "Kata sandi terlalu panjang"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid" },
        { status: 400 }
      );
    }

    const user = await createUser(parsed.data);
    await writeDatabase(user.id, createEmptyDatabase());
    await createSessionForUser(user.id);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar. Silakan masuk atau gunakan email lain." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membuat akun" },
      { status: 500 }
    );
  }
}
