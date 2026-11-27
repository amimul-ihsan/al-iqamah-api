export const MAJHAB_SCHOOLS = ["shafi", "hanafi"] as const;
export const DEFAULT_SCHOOL = MAJHAB_SCHOOLS[1];

export const SUNRISE_FORBIDDEN_MIN = 15;
export const ZAWAL_FORBIDDEN_MIN = 10;
export const SUNSET_FORBIDDEN_MIN = 15;

export const SUPPORTED_METHODS = [
  { id: 0, name: "Jafari / Shia Ithna-Ashari" },
  { id: 1, name: "University of Islamic Sciences, Karachi" },
  { id: 2, name: "Islamic Society of North America" },
  { id: 3, name: "Muslim World League" },
  { id: 4, name: "Umm Al-Qura University, Makkah" },
  { id: 5, name: "Egyptian General Authority of Survey" },
  { id: 7, name: "Institute of Geophysics, University of Tehran" },
  { id: 8, name: "Gulf Region" },
  { id: 9, name: "Kuwait" },
  { id: 10, name: "Qatar" },
  { id: 11, name: "Majlis Ugama Islam Singapura, Singapore" },
  { id: 12, name: "Union Organization islamic de France" },
  { id: 13, name: "Diyanet İşleri Başkanlığı, Turkey" },
  { id: 14, name: "Spiritual Administration of Muslims of Russia" },
  // Requires the `shafaq` parameter.
  { id: 15, name: "Moonsighting Committee Worldwide" },
  { id: 16, name: "Dubai (experimental)" },
  { id: 17, name: "Jabatan Kemajuan Islam Malaysia (JAKIM)" },
  { id: 18, name: "Tunisia" },
  { id: 19, name: "Algeria" },
  { id: 20, name: "KEMENAG - Kementerian Agama Republik Indonesia" },
  { id: 21, name: "Morocco" },
  { id: 22, name: "Comunidade Islamica de Lisboa" },
  {
    id: 23,
    name: "Ministry of Awqaf, Islamic Affairs and Holy Places, Jordan",
  },
] as const;

export const SUPPORTED_METHOD_IDS = new Set(
  SUPPORTED_METHODS.map((m) => String(m.id)),
);
