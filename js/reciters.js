// Reciters. Verse files come from everyayah.com, whole surahs with verse times from mp3quran.net.
// [id, name, folder, 't' when the folder holds whole surahs (times in data/timing.json)]
const EA = 'https://everyayah.com/data/', MQ = 'https://cdn.mp3quran.net/audio/';
export const GROUPS = [
  ['Die Großen', 'The great ones', [['husary', 'Mahmud Khalil al-Husari', 'Husary_64kbps'], ['minshawi', 'Muhammad Siddiq al-Minschawi', 'Minshawy_Murattal_128kbps'], ['basit', 'Abdul Basit Abdus-Samad', 'Abdul_Basit_Murattal_64kbps'], ['banna', 'Mahmud Ali al-Banna', 'mahmoud_ali_al_banna_32kbps'], ['tablawi', 'Muhammad at-Tablawi', 'Mohammad_al_Tablaway_64kbps'], ['jibreel', 'Muhammad Dschibril', 'Muhammad_Jibreel_64kbps']]],
  ['Melodisch (Mudschawwad)', 'Melodic (mujawwad)', [['minshawi-m', 'al-Minschawi, Mudschawwad', 'Minshawy_Mujawwad_64kbps'], ['basit-m', 'Abdul Basit, Mudschawwad', 'Abdul_Basit_Mujawwad_128kbps']]],
  ['Mekka und Medina', 'Makkah and Madinah', [['sudais', 'Abdurrahman as-Sudais', 'Abdurrahmaan_As-Sudais_64kbps'], ['shuraim', 'Saud asch-Schuraim', 'Saood_ash-Shuraym_64kbps'], ['muaiqly', 'Mahir al-Muʿaiqili', 'Maher_AlMuaiqly_64kbps'], ['dosari', 'Yasir ad-Dausari', 'Yasser_Ad-Dussary_128kbps'], ['baleela', 'Bandar Balila', 'bandar-baleela/r1/', 't'], ['juhany', 'Abdullah al-Dschuhani', 'Abdullaah_3awwaad_Al-Juhaynee_128kbps'], ['jaber', 'Ali Dschabir', 'Ali_Jaber_64kbps'], ['hudhaify', 'Ali al-Hudhaifi', 'Hudhaify_64kbps'], ['ayyoub', 'Muhammad Ayyub', 'Muhammad_Ayyoub_64kbps'], ['budair', 'Salah al-Budair', 'Salah_Al_Budair_128kbps']]],
  ['Weitere bekannte', 'More well-known', [['luhaidan', 'Muhammad al-Luhaidan', 'muhammad-luhaidan/r1/', 't'], ['afasy', 'Mischari Raschid al-Afasi', 'Alafasy_64kbps'], ['ghamdi', 'Saad al-Ghamdi', 'Ghamadi_40kbps'], ['ajmi', 'Ahmad al-Adschmi', 'ahmed_ibn_ali_al_ajamy_128kbps'], ['shatri', 'Abu Bakr asch-Schatri', 'Abu_Bakr_Ash-Shaatree_64kbps'], ['qatami', 'Nasir al-Qatami', 'Nasser_Alqatami_128kbps'], ['jalil', 'Khalid al-Dschalil', 'khalid-jalil/r1/', 't'], ['abkar', 'Idris Abkar', 'idrees-abkar/r1/', 't'], ['kurdi', 'Raʿd Muhammad al-Kurdi', 'raad-kurdi/r1/', 't'], ['abbad', 'Faris Abbad', 'Fares_Abbad_64kbps'], ['muhaisni', 'Muhammad al-Muhaisini', 'muhammad-muhaisni/r1/', 't'], ['rifai', 'Hani ar-Rifaʿi', 'Hani_Rifai_64kbps'], ['basfar', 'Abdullah Basfar', 'Abdullah_Basfar_64kbps'], ['matroud', 'Abdullah al-Matrud', 'Abdullah_Matroud_128kbps'], ['qahtani', 'Khalid al-Qahtani', 'Khaalid_Abdullaah_al-Qahtaanee_192kbps']]],
  ['Zum Lernen, langsam', 'For learning, slow', [['husary-l', 'al-Husari, Lehrer-Aufnahme', 'Husary_Muallim_128kbps']]]
];
export const ALL = GROUPS.flatMap(g => g[2]);
export const rec = id => ALL.find(r => r[0] === id) || ALL[0];
const p3 = n => String(n).padStart(3, '0');
export const timed = r => r[3] === 't';
export const verseUrl = (r, s, a) => EA + r[2] + '/' + p3(s) + p3(a) + '.mp3';
export const surahUrl = (r, s) => MQ + r[2] + p3(s) + '.mp3';
