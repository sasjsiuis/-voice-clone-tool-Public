import { NextResponse } from "next/server";
import { createClient, createAdmin } from "@/lib/supabase/server";

export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "লগইন করা নেই" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("generations")
    .select("*, voices(name)")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const admin = createAdmin();
  const withUrls = await Promise.all(
    (data || []).map(async (g) => {
      const { data: signed } = await admin.storage
        .from("audio")
        .createSignedUrl(g.audio_path, 60 * 60);
      return { ...g, audioUrl: signed?.signedUrl };
    })
  );

  return NextResponse.json({ generations: withUrls });
}
