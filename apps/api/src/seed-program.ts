import type { ProgramDoc } from "./i18n.ts";

// Demo program for the flower festival: recurring acts spread over its dates by a fixed weekly rhythm.
// Acts, performers and times are fictional; venues are real places in Namangan, so directions can find them
const EVENT = "flower-festival-2026";
const FIRST_DAY = "2026-05-24";
const LAST_DAY = "2026-07-12";

type Venue = Pick<ProgramDoc, "venueName" | "stage" | "translations">;
type Act = Omit<ProgramDoc, "slug" | "eventSlug" | "date" | "isHighlight" | "source" | keyof Venue>;
type Name = [en: string, uz: string, ru: string];

const venue = ([en, uz, ru]: Name, stage?: Name): Venue => ({
  venueName: en,
  stage: stage?.[0] ?? null,
  translations: {
    uz: { venueName: uz, stage: stage?.[1] ?? null },
    ru: { venueName: ru, stage: stage?.[2] ?? null },
  },
});

const baburPark: Name = ["Babur Park", "Bobur bogʻi", "Парк Бабура"];

const venues = {
  mainStage: venue(baburPark, ["Main stage", "Asosiy sahna", "Главная сцена"]),
  roseAlley: venue(baburPark, ["Rose alley", "Atirgullar xiyoboni", "Аллея роз"]),
  mainGate: venue(baburPark, ["Main gate", "Bosh darvoza", "Главный вход"]),
  centralAlley: venue(baburPark, ["Central alley", "Markaziy xiyobon", "Центральная аллея"]),
  afsonalar: venue(["Afsonalar Vodiysi", "Afsonalar vodiysi", "Афсоналар водийси"]),
  theatre: venue([
    "Alisher Navoi Theatre",
    "Alisher Navoiy nomidagi teatr",
    "Театр имени Алишера Навои",
  ]),
  // Parades head down this street to the park gates
  streets: venue(["Alisher Navoi Street", "Alisher Navoiy koʻchasi", "Улица Алишера Навои"]),
  craftTent: venue(baburPark, ["Craft tent", "Hunarmandlar chodiri", "Шатёр ремёсел"]),
  gardens: venue(baburPark, ["Flower gardens", "Gulzorlar", "Цветочные сады"]),
};

type Text = { title: string; performer: string | null; description: string };

function act(
  slug: string,
  [startTime, endTime]: [string, string],
  where: Venue,
  en: Text,
  uz: Text,
  ru: Text,
): Act & Venue {
  return {
    act: slug,
    startTime,
    endTime,
    ...en,
    venueName: where.venueName,
    stage: where.stage,
    translations: {
      uz: { ...uz, ...where.translations?.uz },
      ru: { ...ru, ...where.translations?.ru },
    },
  };
}

const acts = {
  openingCeremony: act(
    "opening-ceremony",
    ["10:00", "12:00"],
    venues.mainStage,
    {
      title: "Grand opening ceremony",
      performer: "Dance schools of Namangan region",
      description:
        "A thousand dancers in white and red open the 65th festival in front of the main stage.",
    },
    {
      title: "Tantanali ochilish marosimi",
      performer: "Namangan viloyati raqs maktablari",
      description:
        "Oq va qizil liboslardagi mingta raqqosa asosiy sahna oldida 65-festivalni ochib beradi.",
    },
    {
      title: "Торжественное открытие",
      performer: "Танцевальные школы Наманганской области",
      description:
        "Тысяча танцоров в белом и красном открывают 65-й фестиваль перед главной сценой.",
    },
  ),
  carParade: act(
    "car-parade",
    ["16:00", "18:00"],
    venues.streets,
    {
      title: "Opening car parade",
      performer: null,
      description:
        "Classic cars covered in flowers drive through the city centre. Find a spot on the pavement early.",
    },
    {
      title: "Ochilish avtoparadi",
      performer: null,
      description:
        "Gullar bilan bezatilgan klassik avtomobillar shahar markazidan oʻtadi. Yoʻlakdan joyni oldinroq egallang.",
    },
    {
      title: "Открывающий автопарад",
      performer: null,
      description:
        "Классические машины в цветах проезжают по центру города. Займите место на тротуаре пораньше.",
    },
  ),
  littlePetals: act(
    "little-petals",
    ["11:00", "12:00"],
    venues.afsonalar,
    {
      title: "Little Petals dance show",
      performer: "Gulgʻuncha children's ensemble",
      description: "Young dancers in pink tulle perform on the open-air stage. Made for families.",
    },
    {
      title: "“Kichik gulbarglar” raqs shousi",
      performer: "“Gulgʻuncha” bolalar ansambli",
      description:
        "Pushti liboslardagi yosh raqqosalar ochiq sahnada chiqish qiladi. Oilalar uchun.",
    },
    {
      title: "Танцевальное шоу «Лепестки»",
      performer: "Детский ансамбль «Гулгунча»",
      description: "Юные танцоры в розовом выступают на открытой сцене. Для всей семьи.",
    },
  ),
  folkEnsemble: act(
    "folk-ensemble",
    ["16:00", "17:00"],
    venues.mainGate,
    {
      title: "Doira and karnay at the gates",
      performer: "Navbahor folk ensemble",
      description: "Drums, cymbals and long karnay horns welcome visitors at the park entrance.",
    },
    {
      title: "Darvoza oldida doira va karnay",
      performer: "“Navbahor” folklor ansambli",
      description: "Doira, chang va karnay sadolari bogʻ kiraverishida mehmonlarni kutib oladi.",
    },
    {
      title: "Дойра и карнай у ворот",
      performer: "Фольклорный ансамбль «Навбахор»",
      description: "Барабаны, тарелки и длинные карнаи встречают гостей у входа в парк.",
    },
  ),
  streetDance: act(
    "street-dance",
    ["18:00", "19:00"],
    venues.centralAlley,
    {
      title: "Golden valley dance procession",
      performer: "Oltin Vodiy dance troupe",
      description: "Dancers in gold silk move down the central alley. Join in at the end.",
    },
    {
      title: "“Oltin vodiy” raqs yurishi",
      performer: "“Oltin vodiy” raqs guruhi",
      description:
        "Oltin ipak liboslardagi raqqosalar markaziy xiyobon boʻylab yuradi. Oxirida qoʻshiling.",
    },
    {
      title: "Танцевальное шествие «Золотая долина»",
      performer: "Танцевальная труппа «Олтин водий»",
      description:
        "Танцоры в золотом шёлке проходят по центральной аллее. В конце можно присоединиться.",
    },
  ),
  eveningConcert: act(
    "evening-concert",
    ["20:30", "22:30"],
    venues.mainStage,
    {
      title: "Evening concert under the lights",
      performer: "Singers of the Fergana Valley",
      description:
        "Pop and folk songs on the main stage after dark, with the flower beds lit up around you.",
    },
    {
      title: "Chiroqlar ostida kechki konsert",
      performer: "Fargʻona vodiysi xonandalari",
      description:
        "Qorongʻi tushgach asosiy sahnada estrada va xalq qoʻshiqlari, atrofda yoritilgan gulzorlar.",
    },
    {
      title: "Вечерний концерт под огнями",
      performer: "Певцы Ферганской долины",
      description:
        "Эстрада и народные песни на главной сцене после заката, вокруг светятся клумбы.",
    },
  ),
  nightLights: act(
    "night-lights",
    ["21:00", "23:00"],
    venues.gardens,
    {
      title: "Night lights walk",
      performer: null,
      description: "The flower sculptures glow after sunset. Best seen slowly, with a camera.",
    },
    {
      title: "Tungi chiroqlar sayri",
      performer: null,
      description:
        "Quyosh botgach gul haykallari nur sochadi. Kamera bilan, shoshmasdan tomosha qiling.",
    },
    {
      title: "Прогулка среди ночных огней",
      performer: null,
      description: "После заката цветочные скульптуры светятся. Смотреть не спеша, с камерой.",
    },
  ),
  bikeRide: act(
    "bike-ride",
    ["08:00", "09:30"],
    venues.streets,
    {
      title: "Flower bike ride",
      performer: "Namangan cycling club",
      description:
        "An easy morning ride past the flower beds. Bring your own bike or rent one at the gate.",
    },
    {
      title: "Gullar velosayri",
      performer: "Namangan velosport klubi",
      description:
        "Gulzorlar yonidan yengil ertalabki sayr. Velosipedingizni olib keling yoki darvozada ijaraga oling.",
    },
    {
      title: "Цветочный велопробег",
      performer: "Наманганский велоклуб",
      description: "Лёгкая утренняя поездка мимо клумб. Свой велосипед или прокат у входа.",
    },
  ),
  pottery: act(
    "pottery",
    ["15:00", "16:30"],
    venues.craftTent,
    {
      title: "Blue pottery masterclass",
      performer: "Master potters from Rishtan",
      description:
        "Paint your own bowl in the Rishtan style. Pieces are fired and ready the next day.",
    },
    {
      title: "Koʻk sopol boʻyicha mahorat darsi",
      performer: "Rishtonlik usta kulollar",
      description:
        "Rishton uslubida oʻz kosangizni bezang. Buyumlar pishiriladi va ertasi kuni tayyor boʻladi.",
    },
    {
      title: "Мастер-класс по синей керамике",
      performer: "Мастера-гончары из Риштана",
      description:
        "Распишите свою пиалу в риштанском стиле. Изделия обжигают и отдают на следующий день.",
    },
  ),
  costumeParade: act(
    "costume-parade",
    ["17:30", "18:30"],
    venues.centralAlley,
    {
      title: "Nations in costume",
      performer: "Cultural centres of Namangan",
      description:
        "Communities of the region walk in their traditional dress, with music from each culture.",
    },
    {
      title: "Milliy liboslar korteji",
      performer: "Namangan milliy madaniyat markazlari",
      description: "Viloyat jamoalari milliy liboslarda, har bir xalq musiqasi ostida yuradi.",
    },
    {
      title: "Шествие национальных костюмов",
      performer: "Национальные культурные центры Намангана",
      description: "Общины региона проходят в традиционных нарядах под музыку своих народов.",
    },
  ),
  puppetShow: act(
    "puppet-show",
    ["12:00", "13:00"],
    venues.theatre,
    {
      title: "Puppet theatre for kids",
      performer: "Lola puppet troupe",
      description:
        "Folk tales told with hand-made puppets. In Uzbek, easy to follow without words.",
    },
    {
      title: "Bolalar uchun qoʻgʻirchoq teatri",
      performer: "“Lola” qoʻgʻirchoq truppasi",
      description: "Qoʻlda yasalgan qoʻgʻirchoqlar bilan xalq ertaklari. Soʻzsiz ham tushunarli.",
    },
    {
      title: "Кукольный театр для детей",
      performer: "Кукольная труппа «Лола»",
      description: "Народные сказки с куклами ручной работы. На узбекском, понятно и без слов.",
    },
  ),
  bouquetWorkshop: act(
    "bouquet-workshop",
    ["10:30", "12:00"],
    venues.roseAlley,
    {
      title: "Bouquet workshop",
      performer: "Festival florists",
      description: "Build a bouquet from the festival's own flowers and take it home.",
    },
    {
      title: "Guldasta yasash darsi",
      performer: "Festival floristlari",
      description: "Festival gullaridan guldasta yasang va uyga olib keting.",
    },
    {
      title: "Мастерская букетов",
      performer: "Флористы фестиваля",
      description: "Соберите букет из цветов фестиваля и заберите его с собой.",
    },
  ),
  folkCircle: act(
    "folk-circle",
    ["18:30", "19:30"],
    venues.roseAlley,
    {
      title: "Lapar folk dance circle",
      performer: "Mahalla women's ensemble",
      description: "Call-and-response songs and a dance circle anyone can step into.",
    },
    {
      title: "Lapar va xalq raqsi davrasi",
      performer: "Mahalla ayollar ansambli",
      description: "Aytishuv qoʻshiqlari va hamma qoʻshila oladigan raqs davrasi.",
    },
    {
      title: "Круг народного танца и лапара",
      performer: "Женский ансамбль махалли",
      description: "Песни-переклички и танцевальный круг, в который может войти каждый.",
    },
  ),
  giantPuppets: act(
    "giant-puppets",
    ["17:00", "18:00"],
    venues.streets,
    {
      title: "Giant puppet parade",
      performer: null,
      description: "Five-metre puppets and a hot-air balloon lead a parade towards Babur Park.",
    },
    {
      title: "Ulkan qoʻgʻirchoqlar paradi",
      performer: null,
      description: "Besh metrli qoʻgʻirchoqlar va havo shari Bobur bogʻi tomon paradni boshlaydi.",
    },
    {
      title: "Парад гигантских кукол",
      performer: null,
      description: "Пятиметровые куклы и воздушный шар ведут парад к парку Бабура.",
    },
  ),
  floatParade: act(
    "float-parade",
    ["17:00", "18:30"],
    venues.streets,
    {
      title: "Saturday flower floats",
      performer: null,
      description:
        "Trucks turned into gardens roll slowly through the centre, one district at a time.",
    },
    {
      title: "Shanba gul platformalari",
      performer: null,
      description: "Bogʻga aylangan yuk mashinalari markaz boʻylab tuman-tuman sekin oʻtadi.",
    },
    {
      title: "Субботние цветочные платформы",
      performer: null,
      description: "Грузовики, превращённые в сады, медленно едут по центру, район за районом.",
    },
  ),
  closingGala: act(
    "closing-gala",
    ["20:00", "23:00"],
    venues.mainStage,
    {
      title: "Closing gala and fireworks",
      performer: "Festival artists and guests",
      description: "The best acts of the season on one stage, ending with fireworks over the park.",
    },
    {
      title: "Yakuniy gala-konsert va mushakbozlik",
      performer: "Festival ijrochilari va mehmonlari",
      description:
        "Mavsumning eng yaxshi chiqishlari bir sahnada, bogʻ ustida mushakbozlik bilan yakunlanadi.",
    },
    {
      title: "Гала-закрытие и фейерверк",
      performer: "Артисты и гости фестиваля",
      description: "Лучшие номера сезона на одной сцене и фейерверк над парком в финале.",
    },
  ),
};

type Slot = { act: Act & Venue; isHighlight?: boolean };

const DAY_MS = 86_400_000;
const FRIDAY = 5;
const SATURDAY = 6;
const SUNDAY = 0;

// Rotations give each weekday a different mix without listing every date
const mornings = [acts.bouquetWorkshop, acts.littlePetals, acts.puppetShow];
const afternoons = [acts.pottery, acts.folkEnsemble];
const earlyEvenings = [acts.streetDance, acts.costumeParade, acts.folkCircle, acts.giantPuppets];

function slotsFor(dayIndex: number, weekday: number, isLast: boolean): Slot[] {
  if (dayIndex === 0) {
    return [
      { act: acts.openingCeremony, isHighlight: true },
      { act: acts.littlePetals },
      { act: acts.carParade },
      { act: acts.folkEnsemble },
      { act: acts.eveningConcert, isHighlight: true },
      { act: acts.nightLights },
    ];
  }
  if (isLast) {
    return [
      { act: acts.bikeRide },
      { act: acts.folkEnsemble },
      { act: acts.closingGala, isHighlight: true },
      { act: acts.nightLights },
    ];
  }
  const isWeekend = weekday === FRIDAY || weekday === SATURDAY || weekday === SUNDAY;
  const slots: Slot[] = [
    { act: mornings[dayIndex % mornings.length] },
    { act: afternoons[dayIndex % afternoons.length] },
    { act: earlyEvenings[dayIndex % earlyEvenings.length] },
    { act: acts.eveningConcert, isHighlight: weekday === FRIDAY || weekday === SATURDAY },
  ];
  if (weekday === SUNDAY) slots.unshift({ act: acts.bikeRide });
  if (weekday === SATURDAY) slots.push({ act: acts.floatParade });
  if (isWeekend) slots.push({ act: acts.nightLights });
  return slots;
}

function buildProgram(): ProgramDoc[] {
  const first = Date.parse(FIRST_DAY);
  const days = (Date.parse(LAST_DAY) - first) / DAY_MS + 1;
  return Array.from({ length: days }, (_, dayIndex) => {
    const day = new Date(first + dayIndex * DAY_MS);
    const date = day.toISOString().slice(0, 10);
    return slotsFor(dayIndex, day.getUTCDay(), dayIndex === days - 1).map(
      ({ act, isHighlight = false }): ProgramDoc => ({
        ...act,
        slug: `${date}-${act.act}`,
        eventSlug: EVENT,
        date,
        isHighlight,
        source: "demo",
      }),
    );
  }).flat();
}

export const program = buildProgram();
