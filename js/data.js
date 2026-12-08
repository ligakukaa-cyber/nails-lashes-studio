/* Все данные студии в одном месте: цены, длительность, часы работы, контакты.
   Меняете здесь — сайт обновляется сам, верстку трогать не нужно. */

window.MIRE = {
  name: "MIRÉ",
  master: "Алина Миронова",
  city: "Краснодар",
  address: "ул. Северная, 324, 2 этаж, студия 12",
  phone: "+7 (918) 000-24-24",
  phoneRaw: "+79180002424",
  telegram: "mire_studio",       // ник без @
  whatsapp: "79180002424",       // номер без +
  instagramLike: "mire.nails",   // для подписи в соцсетях
  open: { from: 9, to: 21 },     // часы работы, каждый день
  dayOff: [],                    // выходные дни недели: 0 — вс, 1 — пн ...
  minLeadHours: 2,               // записаться можно не раньше чем через N часов
  daysAhead: 21,                 // на сколько дней вперед открыта запись
  step: 30,                      // шаг сетки записи, минут
};

/* cat: mani | pedi | lash | combo.  dur — минуты, price — рубли. */
window.MIRE_SERVICES = [
  { id: "m-clean",  cat: "mani",  name: "Маникюр без покрытия",                 dur: 60,  price: 1200, note: "аппаратный или комбинированный" },
  { id: "m-gel",    cat: "mani",  name: "Маникюр + покрытие гель-лаком",        dur: 120, price: 2300, note: "выравнивание, однотон", hit: true },
  { id: "m-strong", cat: "mani",  name: "Маникюр + укрепление + покрытие",      dur: 150, price: 2700, note: "база с укреплением гелем" },
  { id: "m-french", cat: "mani",  name: "Маникюр + френч / нюд-градиент",       dur: 150, price: 2800, note: "все пальцы" },
  { id: "m-ext",    cat: "mani",  name: "Наращивание ногтей",                   dur: 180, price: 3600, note: "гель или полигель, длина до 2" },
  { id: "m-off",    cat: "mani",  name: "Снятие покрытия чужой работы",         dur: 20,  price: 300,  note: "свое снятие — бесплатно" },

  { id: "p-clean",  cat: "pedi",  name: "Педикюр smart без покрытия",           dur: 75,  price: 2000, note: "стопы + пальчики" },
  { id: "p-gel",    cat: "pedi",  name: "Педикюр smart + гель-лак",             dur: 120, price: 2800, note: "полная обработка стоп", hit: true },
  { id: "p-toes",   cat: "pedi",  name: "Пальчики + покрытие",                  dur: 90,  price: 2200, note: "без обработки стоп" },

  { id: "l-classic",cat: "lash",  name: "Наращивание ресниц, классика",         dur: 120, price: 2500, note: "1 к 1, естественный эффект" },
  { id: "l-2d",     cat: "lash",  name: "Объем 2D",                             dur: 150, price: 2900, note: "самый популярный", hit: true },
  { id: "l-3d",     cat: "lash",  name: "Объем 3D",                             dur: 165, price: 3300, note: "выразительный взгляд" },
  { id: "l-wet",    cat: "lash",  name: "Мокрый эффект / эффект лучиков",       dur: 165, price: 3200, note: "трендовые эффекты" },
  { id: "l-lami",   cat: "lash",  name: "Ламинирование ресниц",                 dur: 75,  price: 2200, note: "с окрашиванием и ботоксом" },
  { id: "l-off",    cat: "lash",  name: "Снятие ресниц",                        dur: 20,  price: 400,  note: "бережным ремувером" },

  { id: "c-mp",     cat: "combo", name: "Маникюр + педикюр с покрытием",        dur: 210, price: 4600, note: "вместо 5 100 ₽", hit: true },
  { id: "c-ml",     cat: "combo", name: "Маникюр с покрытием + ресницы 2D",     dur: 270, price: 4800, note: "вместо 5 200 ₽" },
  { id: "c-all",    cat: "combo", name: "Полный образ: руки, ноги, ресницы 2D", dur: 360, price: 7200, note: "вместо 8 000 ₽" },
];

window.MIRE_CATS = {
  mani: "Маникюр",
  pedi: "Педикюр",
  lash: "Ресницы",
  combo: "Комплексы",
};
