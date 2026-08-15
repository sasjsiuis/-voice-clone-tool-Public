import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdmin } from "@/lib/supabase/server";
import { generateSpeech } from "@/lib/cartesia";

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "লগইন করা নেই" }, { status: 401 });
  }

  const body = await req.json();
  const { text, voiceId, cartesiaVoiceId, language, speed, modelId } = body;

  if (!text || !voiceId || !cartesiaVoiceId) {
    return NextResponse.json(
      { error: "টেক্সট এবং ভয়েস নির্বাচন আবশ্যক" },
      { status: 400 }
    );
  }

  try {
    const audioBuffer = await generateSpeech({
      text,
      voiceId: cartesiaVoiceId,
      language: language || "en",
      speed,
      modelId,
    });

    const admin = createAdmin();
    const fileName = `${user.id}/${Date.now()}.wav`;

    const { error: uploadError } = await admin.storage
      .from("audio")
      .upload(fileName, audioBuffer, { contentType: "audio/wav" });

    if (uploadError) throw uploadError;

    const { data: signedUrl } = await admin.storage
      .from("audio")
      .createSignedUrl(fileName, 60 * 60 * 24 * 7); // 7 days

    const { data: genRow, error: dbError } = await admin
      .from("generations")
      .insert({
        user_id: user.id,
        voice_id: voiceId,
        text,
        audio_path: fileName,
        speed: speed || "normal",
        language: language || "en",
        model_id: modelId || "sonic-2",
      })
      .select()
      .single();

    if (dbError) throw dbError;

    return NextResponse.json({
      generation: genRow,
      audioUrl: signedUrl?.signedUrl,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "ভয়েস জেনারেট করতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
