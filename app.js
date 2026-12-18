/*
  مكتبة المنشاوي
  لإضافة فيديو يدويًا: ارفع ملف MP4 مباشرة في المستودع (مثل 1.mp4) وأضف <article class="video-card"> داخل #videoGrid في index.html، أو أضفه إلى VIDEO_LIBRARY.
  لإضافة تلاوة صوتية: أضف رابط MP3 مباشر إلى AUDIO_TRACKS.
*/
const QURAN_API = "https://api.alquran.cloud/v1";
const AUDIO_TRACKS = [
  // مثال:
  // { title: "سورة مريم - تلاوة مجودة", category: "مجود", url: "https://example.com/maryam.mp3" }
];
const VIDEO_LIBRARY = [
  // اختياري: اتركها فارغة إذا كنت تضيف الفيديوهات يدويًا داخل index.html
  // { title: "تلاوة خاشعة", description: "وصف مختصر للفيديو", src: "1.mp4", poster: "1.jpg" }
];

const $ = (id) => document.getElementById(id);
let surahs = [];
let currentSurah = null;
let currentAyahs = [];
let activeAyah = 0;

async function loadSurahs() {
  try {
    const response = await fetch(`${QURAN_API}/surah`);
    if (!response.ok) throw new Error("تعذر الاتصال بمصدر القرآن");
    const result = await response.json();
    surahs = result.data || [];
    renderSurahs(surahs);
    await selectSurah(1);
  } catch (error) {
    $("surahList").innerHTML = '<div class="empty-state">تعذر تحميل قائمة السور. تحقق من اتصال الإنترنت ثم حدّث الصفحة.</div>';
    $("ayahText").textContent = "تعذر تحميل النص القرآني حاليًا.";
    console.error(error);
  }
}

function renderSurahs(items) {
  $("surahCount").textContent = `${items.length} سورة`;
  $("surahList").innerHTML = items.map(s => `
    <button class="surah-item ${currentSurah?.number === s.number ? "active" : ""}" data-number="${s.number}">
      <span class="surah-num"><span>${s.number}</span></span>
      <span class="surah-name">${s.name}</span>
      <span class="surah-type">${s.revelationType === "Meccan" ? "مكية" : "مدنية"}</span>
    </button>`).join("");
  document.querySelectorAll(".surah-item").forEach(button => {
    button.addEventListener("click", () => selectSurah(Number(button.dataset.number)));
  });
}

async function selectSurah(number) {
  $("ayahText").innerHTML = '<div class="loading">جارٍ تحميل الآيات...</div>';
  try {
    const response = await fetch(`${QURAN_API}/surah/${number}`);
    if (!response.ok) throw new Error("تعذر تحميل السورة");
    const result = await response.json();
    currentSurah = result.data;
    currentAyahs = currentSurah.ayahs || [];
    activeAyah = 0;
    $("currentSurah").textContent = currentSurah.name;
    $("surahMeta").textContent = `${currentSurah.numberOfAyahs} آية · ${currentSurah.revelationType === "Meccan" ? "مكية" : "مدنية"}`;
    $("bismillah").style.display = number === 1 || number === 9 ? "none" : "block";
    renderAyahs();
    renderSurahs(surahs);
    $("ayahStatus").textContent = `سورة ${currentSurah.name}`;
  } catch (error) {
    $("ayahText").innerHTML = '<div class="empty-state">لم نتمكن من تحميل السورة. حاول مرة أخرى.</div>';
    console.error(error);
  }
}

function renderAyahs() {
  $("ayahText").innerHTML = currentAyahs.map((ayah, index) => `
    <span class="ayah ${index === activeAyah ? "active" : ""}" data-index="${index}">${ayah.text}</span>
    <span class="ayah-end">۞${toArabicNumber(ayah.numberInSurah)}</span>
  `).join(" ");
  document.querySelectorAll(".ayah").forEach(node => {
    node.addEventListener("click", () => {
      activeAyah = Number(node.dataset.index);
      document.querySelectorAll(".ayah").forEach((item, i) => item.classList.toggle("active", i === activeAyah));
      $("ayahStatus").textContent = `الآية ${toArabicNumber(activeAyah + 1)} من ${currentSurah.name}`;
    });
  });
}

function toArabicNumber(number) {
  return String(number).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

function renderAudio() {
  const catalog = $("audioCatalog");
  if (!AUDIO_TRACKS.length) {
    catalog.innerHTML = '<div class="empty-state">ستظهر التلاوات هنا بعد إضافة روابط MP3 داخل قائمة AUDIO_TRACKS في ملف app.js.</div>';
    return;
  }
  catalog.innerHTML = AUDIO_TRACKS.map((track, i) => `
    <button class="track-card" data-track="${i}">
      <span class="play-dot">▶</span><span><b>${escapeHTML(track.title)}</b><small>${escapeHTML(track.category || "تلاوة للشيخ المنشاوي")}</small></span>
    </button>`).join("");
  catalog.querySelectorAll("[data-track]").forEach(button => {
    button.addEventListener("click", () => playTrack(Number(button.dataset.track)));
  });
}

function playTrack(index) {
  const track = AUDIO_TRACKS[index];
  if (!track?.url) return;
  $("audioPlayer").src = track.url;
  $("audioTitle").textContent = track.title;
  $("audioHint").textContent = track.category || "تلاوة للشيخ محمد صديق المنشاوي";
  $("audioPlayer").play().catch(() => {});
}

function renderVideos() {
  const grid = $("videoGrid");
  if (!grid) return;

  if (VIDEO_LIBRARY.length) {
    grid.innerHTML = VIDEO_LIBRARY.map(video => `
      <article class="video-card">
        <video controls preload="metadata" ${video.poster ? `poster="${escapeAttr(video.poster)}"` : ""}>
          <source src="${escapeAttr(video.src)}" type="video/mp4">
          متصفحك لا يدعم تشغيل الفيديو.
        </video>
        <div class="video-details"><b>${escapeHTML(video.title)}</b><p>${escapeHTML(video.description || "من مكتبة فيديوهات الشيخ المنشاوي")}</p></div>
      </article>`).join("");
    return;
  }

  if (!grid.querySelector(".video-card")) {
    grid.innerHTML = '<div class="empty-state">لم تتم إضافة فيديوهات بعد. ارفع ملف الفيديو مباشرة في المستودع ثم أضف بطاقة video-card داخل index.html.</div>';
  }
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function escapeAttr(value) { return escapeHTML(value); }

$("surahSearch").addEventListener("input", event => {
  const term = event.target.value.trim();
  renderSurahs(surahs.filter(s => s.name.includes(term) || String(s.number).includes(term)));
});
$("copyAyah").addEventListener("click", async () => {
  const text = currentAyahs.map(a => a.text).join(" ۞ ");
  try {
    await navigator.clipboard.writeText(text);
    $("ayahStatus").textContent = "تم نسخ آيات السورة";
  } catch {
    $("ayahStatus").textContent = "تعذر النسخ؛ قد تحتاج إلى فتح الموقع عبر HTTPS";
  }
});
$("menuToggle").addEventListener("click", () => $("mainNav")?.classList.toggle("open"));
const nav = document.querySelector(".topbar nav");
$("menuToggle").addEventListener("click", () => nav.classList.toggle("open"));
nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => nav.classList.remove("open")));

renderAudio();
renderVideos();
loadSurahs();
