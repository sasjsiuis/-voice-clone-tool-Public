"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Voice = {
  id: string;
  cartesia_voice_id: string;
  name: string;
  description: string | null;
  language: string;
};

export default function Dashboard() {
  const [tab, setTab] = useState<"clone" | "tts">("clone");
  const [voices, setVoices] = useState<Voice[]>([]);
  const router = useRouter();
  const supabase = createClient();

  // clone form state
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [cloneLang, setCloneLang] = useState("en");
  const [cloning, setCloning] = useState(false);
  const [cloneError, setCloneError] = useState("");
  const [cloneSuccess, setCloneSuccess] = useState("");

  // tts form state
  const [text, setText] = useState("");
  const [selectedVoiceId, setSelectedVoiceId] = useState("");
  const [speed, setSpeed] = useState("normal");
  const [ttsLang, setTtsLang] = useState("en");
  const [modelId, setModelId] = useState("sonic-2");
  const [generating, setGenerating] = useState(false);
  const [ttsError, setTtsError] = useState("");
  const [audioUrl, setAudioUrl] = useState("");

  useEffect(() => {
    loadVoices();
  }, []);

  async function loadVoices() {
    const res = await fetch("/api/voices");
    const data = await res.json();
    if (data.voices) {
      setVoices(data.voices);
      if (data.voices.length > 0 && !selectedVoiceId) {
        setSelectedVoiceId(data.voices[0].id);
      }
    }
  }

  async function handleClone(e: React.FormEvent) {
    e.preventDefault();
    setCloneError("");
    setCloneSuccess("");
    if (!file || !name) {
      setCloneError("অডিও ফাইল এবং নাম দিন");
      return;
    }
    setCloning(true);
    const form = new FormData();
    form.append("audio", file);
    form.append("name", name);
    form.append("description", description);
    form.append("language", cloneLang);

    const res = await fetch("/api/clone", { method: "POST", body: form });
    const data = await res.json();
    setCloning(false);

    if (!res.ok) {
      setCloneError(data.error || "ক্লোন ব্যর্থ হয়েছে");
      return;
    }

    setCloneSuccess(`"${name}" ভয়েস সফলভাবে ক্লোন হয়েছে`);
    setName("");
    setDescription("");
    setFile(null);
    loadVoices();
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setTtsError("");
    setAudioUrl("");

    const voice = voices.find((v) => v.id === selectedVoiceId);
    if (!text || !voice) {
      setTtsError("টেক্সট লিখুন এবং একটি ভয়েস সিলেক্ট করুন");
      return;
    }

    setGenerating(true);
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        voiceId: voice.id,
        cartesiaVoiceId: voice.cartesia_voice_id,
        language: ttsLang,
        speed,
        modelId,
      }),
    });
    const data = await res.json();
    setGenerating(false);

    if (!res.ok) {
      setTtsError(data.error || "জেনারেট ব্যর্থ হয়েছে");
      return;
    }

    setAudioUrl(data.audioUrl);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="container">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
        <h1 className="display" style={{ fontSize: "1.6rem" }}>
          Voice Clone <span className="accent">Studio</span>
        </h1>
        <button className="btn" onClick={handleLogout}>লগআউট</button>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === "clone" ? "active" : ""}`} onClick={() => setTab("clone")}>
          Instant Clone
        </button>
        <button className={`tab ${tab === "tts" ? "active" : ""}`} onClick={() => setTab("tts")}>
          Text to Speech
        </button>
      </div>

      {tab === "clone" && (
        <div className="card">
          <h2 className="display" style={{ fontSize: "1.1rem", marginBottom: 20 }}>
            নতুন ভয়েস ক্লোন করুন
          </h2>
          <form onSubmit={handleClone}>
            <label>অডিও ফাইল (১০-৩০ সেকেন্ড, পরিষ্কার আওয়াজ)</label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <label>নাম</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: My Voice" />
            <label>ডেসক্রিপশন (অপশনাল)</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} />
            <label>ভাষা</label>
            <select value={cloneLang} onChange={(e) => setCloneLang(e.target.value)}>
              <option value="en">English</option>
              <option value="bn">বাংলা</option>
              <option value="hi">Hindi</option>
            </select>
            {cloneError && <div className="error">{cloneError}</div>}
            {cloneSuccess && <div className="mono accent" style={{ marginBottom: 12 }}>{cloneSuccess}</div>}
            <button className="btn" type="submit" disabled={cloning}>
              {cloning ? "ক্লোন হচ্ছে..." : "Clone Voice"}
            </button>
          </form>
        </div>
      )}

      {tab === "tts" && (
        <div className="card">
          <h2 className="display" style={{ fontSize: "1.1rem", marginBottom: 20 }}>
            টেক্সট থেকে ভয়েস জেনারেট করুন
          </h2>
          <form onSubmit={handleGenerate}>
            <label>টেক্সট</label>
            <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />

            <label>Select Voice</label>
            <select value={selectedVoiceId} onChange={(e) => setSelectedVoiceId(e.target.value)}>
              <option value="">-- নির্বাচন করুন --</option>
              {voices.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
            {voices.length === 0 && (
              <p className="mono">কোনো ভয়েস নেই — আগে "Instant Clone" থেকে একটা ভয়েস তৈরি করুন।</p>
            )}

            <div className="row">
              <div>
                <label>Speed</label>
                <select value={speed} onChange={(e) => setSpeed(e.target.value)}>
                  <option value="slowest">Slowest</option>
                  <option value="slow">Slow</option>
                  <option value="normal">Normal</option>
                  <option value="fast">Fast</option>
                  <option value="fastest">Fastest</option>
                </select>
              </div>
              <div>
                <label>Language</label>
                <select value={ttsLang} onChange={(e) => setTtsLang(e.target.value)}>
                  <option value="en">English</option>
                  <option value="bn">বাংলা</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>
            </div>

            <label>Model ID</label>
            <input value={modelId} onChange={(e) => setModelId(e.target.value)} />

            {ttsError && <div className="error">{ttsError}</div>}
            <button className="btn" type="submit" disabled={generating}>
              {generating ? "জেনারেট হচ্ছে..." : "Generate"}
            </button>

            {audioUrl && (
              <div>
                <audio controls src={audioUrl} />
                <a className="mono accent" href={audioUrl} download style={{ display: "inline-block", marginTop: 8 }}>
                  ⬇ ডাউনলোড করুন
                </a>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
