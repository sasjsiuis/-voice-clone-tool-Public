import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdmin } from "@/lib/supabase/server";
import { cloneVoice } from "@/lib/cartesia";

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "লগইন করা নেই" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("audio") as File | null;
  const name = (form.get("name") as string) || "";
  const description = (form.get("description") as string) || "";
  const language = (form.get("language") as string) || "en";

  if (!file || !name) {
    return NextResponse.json(
      { error: "অডিও ফাইল ও নাম আবশ্যক" },
      { status: 400 }
    );
  }

  try {
    const cloned = await cloneVoice({ file, name, description, language });

    const admin = createAdmin();
    const { data, error } = await admin
      .from("voices")
      .insert({
        user_id: user.id,
        cartesia_voice_id: cloned.id,
        name,
        description,
        language,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ voice: data });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "ক্লোন করতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
