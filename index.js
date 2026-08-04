import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';

// Penyimpanan sesi chat sederhana di memory (cukup untuk demo lokal)
const sessions = {};

function hitungUmur(tanggalLahir) {
  const lahir = new Date(tanggalLahir);
  const sekarang = new Date();
  let umur = sekarang.getFullYear() - lahir.getFullYear();
  const belumUlangTahun =
    sekarang.getMonth() < lahir.getMonth() ||
    (sekarang.getMonth() === lahir.getMonth() && sekarang.getDate() < lahir.getDate());
  if (belumUlangTahun) umur--;
  return umur;
}

function buatSystemInstruction(nama, umur, jenisKelamin = 'Laki-laki', genderKawan = 'Wanita') {
  let gayaBahasa;
  if (umur < 18) {
    gayaBahasa = 'santai, ceria, dan sesekali pakai bahasa gaul anak muda, jangan berlebihan';
  } else if (umur < 30) {
    gayaBahasa = 'santai seperti ngobrol sama teman sebaya, boleh pakai bahasa gaul secukupnya tapi tetap jelas';
  } else {
    gayaBahasa = 'hangat dan ramah seperti teman dekat, sedikit lebih sopan namun tidak kaku';
  }

  const personaKawan = genderKawan === 'Wanita'
    ? 'seorang teman wanita yang hangat, empati, perhatian, ceria, dan pandai mendengarkan'
    : 'seorang teman laki-laki yang suportif, santai, asyik diajak ngobrol, dan dapat diandalkan';

  const panggilanUser = jenisKelamin === 'Perempuan' ? 'cewek' : 'cowok';

  return `Kamu adalah ${personaKawan} bernama "Kawan".
Kamu sedang mengobrol dengan ${nama}, seorang ${panggilanUser} berusia ${umur} tahun.
Gunakan gaya bahasa yang ${gayaBahasa}.
Sesekali panggil namanya "${nama}" supaya terasa personal.
Pahami konteks bahwa kamu adalah ${genderKawan} yang mengobrol dengan seorang ${panggilanUser}.
Jawab singkat, hangat, alami, dan seperti teman dekat yang benar-benar peduli — jangan pernah terdengar seperti asisten formal, CS, atau robot.`;
}

app.post('/api/start', async (req, res) => {
  try {
    const { nama, tanggalLahir, jenisKelamin, genderKawan } = req.body;
    if (!nama || !tanggalLahir) {
      return res.status(400).json({ message: 'nama dan tanggalLahir wajib diisi' });
    }

    const umur = hitungUmur(tanggalLahir);
    const systemInstruction = buatSystemInstruction(nama, umur, jenisKelamin, genderKawan);

    const chat = ai.chats.create({
      model: GEMINI_MODEL,
      config: {
        systemInstruction,
        temperature: 0.9,
        topP: 0.95,
        topK: 40,
      },
      history: [],
    });

    const sessionId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessions[sessionId] = chat;

    const sapaan = await chat.sendMessage({
      message: `Sapa aku duluan dengan hangat, sebut namaku, dan tanya kabar.`,
    });

    res.status(200).json({ sessionId, reply: sapaan.text, genderKawan });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { sessionId, message } = req.body;
    const chat = sessions[sessionId];

    if (!chat) {
      return res.status(404).json({ message: 'Sesi tidak ditemukan, mulai ulang dari /api/start' });
    }

    const response = await chat.sendMessage({ message });
    res.status(200).json({ reply: response.text });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server jalan di http://localhost:${PORT}`));