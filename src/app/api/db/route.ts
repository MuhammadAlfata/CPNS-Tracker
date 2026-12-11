import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getStorageBackend, readDatabase, writeDatabase } from "@/lib/storage/server-db";
import type { AppDatabase } from "@/types/domain";

export async function GET() {
  const backend = getStorageBackend();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Autentikasi diperlukan untuk mengakses data ini." },
        { status: 401 }
      );
    }

    const db = await readDatabase(user.id);
    return NextResponse.json(db, {
      headers: { "X-Storage-Backend": backend },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Gagal memuat database",
        backend,
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const backend = getStorageBackend();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Autentikasi diperlukan untuk menyimpan data ini." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as AppDatabase;
    if (!body || !Array.isArray(body.topics) || !Array.isArray(body.practiceSessions)) {
      return NextResponse.json({ error: "Format database tidak valid" }, { status: 400 });
    }
    await writeDatabase(user.id, body);
    return NextResponse.json({
      ok: true,
      backend,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Gagal menyimpan database",
        backend,
      },
      { status: 500 }
    );
  }
}
