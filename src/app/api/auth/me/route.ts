import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getStorageBackend } from "@/lib/storage/server-db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return NextResponse.json({
      user,
      storageBackend: getStorageBackend(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        user: null,
        storageBackend: getStorageBackend(),
        error: err instanceof Error ? err.message : "Gagal memeriksa sesi",
      },
      { status: 500 }
    );
  }
}
