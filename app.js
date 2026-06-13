const chat = document.querySelector("#chat");
const quickReplies = document.querySelector("#quickReplies");
const statusLine = document.querySelector("#status");

let isBusy = false;
let openedDrafts = new Set();
let openedWishes = new Set();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const scrollToBottom = () => {
  chat.scrollTop = chat.scrollHeight;
};

const setStatus = (text) => {
  statusLine.textContent = text;
};

const addMessage = (text, type = "incoming") => {
  const row = document.createElement("div");
  row.className = `message-row ${type}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;

  row.appendChild(bubble);
  chat.appendChild(row);
  scrollToBottom();
};

const showTyping = async (duration = 900) => {
  setStatus("печатает...");

  const row = document.createElement("div");
  row.className = "typing-row";
  row.innerHTML = `
    <div class="typing-bubble" aria-label="Печатает">
      <span></span><span></span><span></span>
    </div>
  `;

  chat.appendChild(row);
  scrollToBottom();
  await sleep(duration);
  row.remove();
  setStatus("в сети");
};

const sendSequence = async (messages, delay = 760) => {
  for (const message of messages) {
    await showTyping(Math.min(1300, Math.max(560, message.length * 28)));
    addMessage(message);
    await sleep(delay);
  }
};

const clearReplies = () => {
  quickReplies.innerHTML = "";
};

const ask = (options) =>
  new Promise((resolve) => {
    clearReplies();

    options.forEach((option) => {
      const button = document.createElement("button");
      button.className = "reply-button";
      button.type = "button";
      button.textContent = option.label;
      button.addEventListener("click", () => {
        if (isBusy) return;
        clearReplies();
        addMessage(option.label, "outgoing");
        resolve(option.value ?? option.label);
      });
      quickReplies.appendChild(button);
    });

    scrollToBottom();
  });

const createMemoryCard = ({ title, cover, text, button = "открыть", image = "" }) =>
  new Promise((resolve) => {
    const isGallery = title.toLowerCase().includes("галере") || button.toLowerCase().includes("галере");

    if (isGallery) {
      const card = document.createElement("article");
      card.className = "photo-gallery-message";
      card.innerHTML = `
        <p class="card-title">${title}</p>
        <p class="card-text">Я НЕ ПЕРЕСТАНУ МОМЕНТЫ ИСКАТЬ ТАКИЕ. боше я перечтала некоторые моменты нашей переписки, я щас расплачусь от милоты</p>
        <figure class="photo-message">
          <img src="./assets/gallery-1.jpg?v=3" alt="Скриншот переписки 1" loading="eager">
          <figcaption>1/3</figcaption>
        </figure>
        <figure class="photo-message">
          <img src="./assets/gallery-2.jpg?v=3" alt="Скриншот переписки 2" loading="eager">
          <figcaption>2/3</figcaption>
        </figure>
        <figure class="photo-message">
          <img src="./assets/gallery-3.jpg?v=3" alt="Скриншот переписки 3" loading="eager">
          <figcaption>3/3</figcaption>
        </figure>
        <button type="button">дальше</button>
      `;

      card.querySelectorAll("img").forEach((image) => {
        image.addEventListener("error", () => {
          image.replaceWith(document.createTextNode("картинка не загрузилась, проверь папку assets"));
        });
      });

      card.querySelector("button").addEventListener("click", () => {
        resolve();
      });

      chat.appendChild(card);
      scrollToBottom();
      return;
    }

    const card = document.createElement("article");
    card.className = "memory-card";
    const coverStyle = image ? ` style="background-image: linear-gradient(rgba(5, 7, 13, 0.16), rgba(5, 7, 13, 0.5)), url('${image}')"` : "";
    card.innerHTML = `
      <p class="card-title">${title}</p>
      <div class="memory-cover${image ? " has-image" : ""}"${coverStyle}>${cover}</div>
      <p class="card-text">нажми, если хочешь открыть</p>
      <button type="button">${button}</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      card.innerHTML = `
        <p class="card-title">${title}</p>
        <p class="card-text">${text}</p>
        <button type="button">закрыть</button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        resolve();
      });
      scrollToBottom();
    });

    chat.appendChild(card);
    scrollToBottom();
  });

const createRevealMessage = ({ title, duration, buttonLabel = "открыть", text }) =>
  new Promise((resolve) => {
    const card = document.createElement("article");
    card.className = "voice-card";

    const heights = [14, 24, 18, 30, 20, 27, 16, 25, 32, 18, 26, 14, 22, 28];
    card.innerHTML = `
      <button class="play" type="button" aria-label="${buttonLabel}">▶</button>
      <div>
        <div class="wave" aria-hidden="true">
          ${heights.map((height) => `<span style="--h:${height}px"></span>`).join("")}
        </div>
        <span class="card-title">${title}</span>
      </div>
      <span class="voice-time">${duration || ""}</span>
    `;

    const playButton = card.querySelector(".play");
    playButton.addEventListener(
      "click",
      () => {
        card.classList.add("opened");
        card.innerHTML = `
          <p class="card-title">${title}</p>
          <p class="card-text">${text}</p>
          <button type="button">дальше</button>
        `;
        card.querySelector("button").addEventListener("click", () => {
          scrollToBottom();
          resolve();
        });
        scrollToBottom();
      },
      { once: true },
    );

    chat.appendChild(card);
    scrollToBottom();
  });

const createUnlockCard = ({ title, items, onComplete }) => {
  const card = document.createElement("article");
  card.className = "choice-card";
  card.innerHTML = `<p class="card-title">${title}</p><p class="card-text">открой все, кис</p>`;

  items.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.addEventListener("click", () => {
      button.disabled = true;
      button.textContent = "прочитано";
      const paragraph = document.createElement("p");
      paragraph.className = "card-text";
      paragraph.textContent = item.text;
      card.insertBefore(paragraph, button.nextSibling);
      item.opened.add(item.label);
      scrollToBottom();

      if (item.opened.size === items.length) {
        onComplete();
      }
    });
    card.appendChild(button);
  });

  chat.appendChild(card);
  scrollToBottom();
};

const createFinalCard = () => {
  const card = document.createElement("article");
  card.className = "final-card";
  card.innerHTML = `
    <p class="card-title">маленький финал</p>
    <h2>С днем рождения, кисонька</h2>
    <p class="card-text">
      Спасибо, что ты есть.<br>
      Спасибо, что ты именно ты.<br>
      Я очень тебя люблю.
    </p>
    <p class="card-text">это место всегда можно открыть снова, оно только для тебя </p>
    <div class="final-actions">
      <button type="button" data-action="restart">перечитать с начала</button>
      <button type="button" data-action="kiss">цемнуть в ответ</button>
    </div>
  `;

  card.querySelector('[data-action="restart"]').addEventListener("click", () => {
    window.location.reload();
  });

  card.querySelector('[data-action="kiss"]').addEventListener("click", async () => {
    addMessage("цем цем", "outgoing");
    await sendSequence(["урааа", "цем цем моя кисааа"]);
  });

  chat.appendChild(card);
  scrollToBottom();
};

const run = async () => {
  isBusy = true;
  await sleep(900);
  await sendSequence(["Привее, кисонька, как у тебя дела?"], 300);
  isBusy = false;

  const hello = await ask([
    { label: "Брибет, хорошо", value: "soft" },
    { label: "ПРИВЕ ЛЮБИМАЯ, всо храшо", value: "loud" },
  ]);

  isBusy = true;
  if (hello === "loud") {
    await sendSequence(["моя  ты бусинка"]);
  }
  await sendSequence(["ты милая очень", "я соскучилась"]);
  isBusy = false;

  const miss = await ask([
    { label: "я тоше", value: "too" },
    { label: "цем цем", value: "kiss" },
  ]);

  isBusy = true;
  await sendSequence(miss === "too" ? ["а я сильнее бебебе"] : ["цем цем цем цем цем"]);
  await sendSequence(["ладно, к сути", "я сделала тебе подарок", "лол, почему это так смешно звучит"]);
  isBusy = false;

  const gift = await ask([
    { label: "и што там", value: "what" },
    { label: "говори уже, мне страшно", value: "scared" },
    { label: "спасибо хорошо", value: "thanks" },
  ]);

  isBusy = true;
  const giftReplies = {
    what: ["щас покажу", "только не торопи меня, я ссусь"],
    scared: ["не ссы маруся, я тоже ссуся",],
    thanks: ["цем", "пожалуйста хорошо", " и так"],
  };
  await sendSequence(giftReplies[gift]);
  await sendSequence([
    "честно, я не особо понимаю смысл того, что я делаю, но я хочу тебе дать все, что у меня есть..",
    "ну короче",
    "это похоже на переписку, не так ли?",
    "но это не совсем она",
  ]);
  isBusy = false;

  const meaning = await ask([
    { label: "и что же это тогда?", value: "place" },
    { label: "ты драматизируеш", value: "drama" },
    { label: "хорошо?", value: "ok" },
  ]);

  isBusy = true;
  const meaningReplies = {
    place: ["это просто место где я с тобой болтаю. Как обычно, но медленнее"],
    drama: [
      "блин кис нет, я пытаюсь писать красиво но у меня плохо выходит.",
      "я пыталась создать подарок, который тебе запомнится.",
      "я пыталась создать эмоции, посмотрим получится ли...",
    ],
    ok: [
      "клянусь ты милая очень.",
      "я пыталась создать подарок, который тебе запомнится.",
      "я пыталась создать эмоции, посмотрим получится ли.",
    ],
  };
  await sendSequence(meaningReplies[meaning]);
  await sendSequence([
    "короче",
    "тут есть штуки",
    "всякие слова там, картинки",
    "и, возможно, я буду немного позориться",
    "но тебе можно",
  ]);

  await sendSequence([
    "начнем с простого",
    "я тут нашла кое что, что мне хотелось тебе показать",
  ]);

  await createMemoryCard({
    title: "стих, который я написала думая о тебе",
    cover: "честно это было давно, но я хочу показать именно сейчас",
    image: "./assets/memory-1-bg.jpg?v=1",
    text:
      "Не знаю, как это назвать <br> И слов подходящих не знаю. <br>Но почему-то каждый раз <br> О ком-то одном вспоминаю ",
  });

  

  await sendSequence([
    "я часто думаю, что самые важные вещи сложно сказать нормально",
    "начинаешь красиво",
    "а получается то что получается, не идеально но все же",
    "но, возможно, это даже честнее",
    "я хотела записать голосовое",
    "но потом поняла, что буду стесняться",
    "поэтому вот тебе голосовое без голоса",
    "оно всё равно звучит мной",
  ]);

  await createRevealMessage({
    title: "немое голосовое",
    duration: "0:38",
    text:
      "я соскучилась, просто очень.<br>и мне хотелось, чтобы ты открыла это место<br>и почувствовала, что я рядом.<br>даже если я не рядом физически.<br>я тут и я всегда с тобой. цем.",
  });
  await sendSequence(["ух епать", "видишь сколько я уже написала", "это уже успех, писда я крутая"]);
  isBusy = false;

  const voiceReply = await ask([
    { label: "я буду пересматривать", value: "again" },
    { label: "коые ты што твориш", value: "love" },
    { label: "ты дурочка", value: "silly" },
  ]);

  isBusy = true;
  const voiceReplies = {
    again: ["сколько хочешь киса", "это все теперь живет тут"],
    love: ["БЛИН МНЕ СМЕШНО И СТРАШНО", "цееем"],
    silly: ["тупа я блин" , "тока для тебя"],
  };

  await sendSequence(voiceReplies[voiceReply]);
  await sendSequence(["так ну", "я предупреждала, что может будет немножка кринж, но дальше больше"]);
  isBusy = false;

  const holding = await ask([
    { label: "я держусь", value: "hold" },
    { label: "я уже всё", value: "done" },
    { label: "ты смешная", value: "funny" },
  ]);

  isBusy = true;
  const holdingReplies = {
    hold: ["умничка моя"],
    done: ["НЕТ РАНО", "у нас еще программа минимум"],
    funny: ["я вообще-то серьезный программист ало блин", "почти"],
  };
  await sendSequence(holdingReplies[holding]);
  await sendSequence(["проверка связи", "ты там как?"]);
  isBusy = false;

  const mood = await ask([
    
    { label: "я улыбнулась", value: "smile" },
    { label: "я не знаю что сказать", value: "silent" },
    { label: "продолжай", value: "go" },
  ]);

  isBusy = true;
  const moodReplies = {
   
    smile: ["все", "функция сайта выполнена", "закрывай", "ало нет не смей, не закрывай если вдруг собралась"],
    silent: ["можно ничего не говорить", "просто будь тут"],
    go: ["да, моя любимая" , "сэр да сэр"],  
  };



  await sendSequence(moodReplies[mood]);
  await sendSequence([
    "еще у меня есть черновики",
    "типа сообщения, которые я могла бы отправить тебе в разные моменты",
    "но не отправила",
    "потому что я загадочная видиш какая, мне нужна картинка со спанчбобом в капюшоне РЖУ",
  ]);

  await new Promise((resolve) => {
    createUnlockCard({
      title: "архив черновиков",
      items: [
        {
          label: "когда я скучала",
          opened: openedDrafts,
          text:
            "Я так скучаю по тебе, не только когда тебя нет рядом. Иногда я скучаю даже когда мы переписываемся или говорим по звонку, потому что хочется держать тебя за руку",
        },
        {
          label: "когда ты была смешная",
          opened: openedDrafts,
          text:
            "Ты всегда очень смешная, но иногда особенно. Когда нервничаешь по мелочам, когда говоришь что то типа села-дала или когда просто начинаешь нести чушь. Мне все это очень нравится, продолжай в том же духе",
        },
        {
          label: "когда я хотела сказать важное",
          opened: openedDrafts,
          text:
            "Мне кажется, ты делаешь мою жизнь мягче и светлее(?). Не проще и не идеальнее, именно мягче. И это уже очень много, за это ты мне очень дорога",
        },
      ],
      onComplete: resolve,
    });
  });

  await sendSequence(["ну вот", "теперь ты официально прочитала мое сердце", "поздравляю, доступ повышен"]);
  isBusy = false;

  const access = await ask([
    { label: "я сохраню это", value: "save" },
    { label: "пиши мне такое не по праздикам ", value: "write" },
    { label: "доступ принят", value: "access" },
  ]);

  isBusy = true;
  const accessReplies = {
    save: ["я надеялась, что ты захочешь"],
    write: ["буду", "постараюсь", "кусай чаще"],
    access: ["цем", "пользователь кисонька авторизован"],
  };
  await sendSequence(accessReplies[access]);
  await sendSequence([
    "дальше будут картинки",
    "потому что я не придумала почему блин",
    "так надо короче",
  ]);

  await createMemoryCard({
    title: "маленькая галерея смехуятинки",
    cover: "4 картинки",
    button: "открыть галерею",
    text:
      "Я НЕ ПЕРЕСТАНУ МОМЕНТЫ ИСКАТЬ ТАКИЕ. боше я перечтала некоторые моменты нашей переписки, я щас расплачусь от милоты",
  });

  await sendSequence(["я бы, конечно, добавила сюда весь писец", "но тогда сайт бы закончился в твое 15 летие ", "теперь выбирай",]);

  await new Promise((resolve) => {
    createUnlockCard({
      title: "выбери, что открыть",
      items: [
        {
          label: "что я мне в тебе нравится",
          opened: openedWishes,
          text:
            "Я люблю, как ты существуешь честна. Как ты можешь быть смешной шо писда, упрямой такой что котакбас, нежной, странной и очень очень милой. Рядом с тобой мне можно просто быть",
        },
        {
          label: "что я тебе желаю",
          opened: openedWishes,
          text:
            "Я желаю тебе нашей совместной старости, желаю чтобы все было хорошо и ты никогда никогда не плакала киса. Я очень не люблю когда ты плачешь, если грустно то мне пиши обязательно. И еще желаю много много денег. цем цем",
        },
        {
          label: "что я хочу нам",
          opened: openedWishes,
          text:
            "Я хочу нам еще много разговоров и моментов. Тупых очень, важных, ночных, сонных, смешных. Хочу “ты не спишь?”. Хочу “смотри что нашла”. Хочу “я рядом”. Хочу нас и тебя",
        },
      ],
      onComplete: resolve,
    });
  });

  await sendSequence([
    "ладно",
    "кажется, я щас стану совсем серьезной",
    "тяжко тяжко",
    "знаешь",
    "я правда очень рада, что ты есть",
    "типа блять кис",
    "это как факт",
    "как что-то, на что можно опереться(?) понимаешь",
    "я не всегда умею говорить красиво",
    "если честно то мне кажеться что вообще не умею",
    "но за этим все то же самое",
    "ты мне очень дорога, а еще очень любима",
    "и если вдруг ты когда-нибудь забудешь",
    "какая ты милая",
    "какая ты любимая",
    "какая ты бусинка и киса",
    "открой это место",
    "я специально оставила напоминание",
  ]);
  isBusy = false;

  const remember = await ask([
    { label: "я запомню", value: "remember" },
    { label: "я открою еще много раз", value: "opened" },
    { label: "иди сюда", value: "come" },
  ]);

  isBusy = true;
  const rememberReplies = {
    remember: ["хорошо", "но я все равно буду напоминать"],
    opened: ["я буду очень очень рада"],
    come: ["уже бегу мысленно", "очень быстро", "сюка я бегун"],
  };
  await sendSequence(rememberReplies[remember]);
  await sendSequence(["перед финалом еще одно",]);

  await createMemoryCard({
    title: "почти финальное послание",
    cover: "открыть",
    image: "./assets/pre-final-bg.jpg?v=1",
    text:
      "Мы уже прошли через многое мне кажеться, но пока что никогда сильно не ругались кстати. Я надеюсь что так будет всегда, что мы пройдем еще через много твоих любовников, через мои глупые поступки и всякие милые моменты. Я хочу чтобы ты знала, что я всегда буду рядом, что бы ни случилось и я всегда на твоей стороне. Пиши мне в любое время суток, пожалуйста. Еще я хотела извиниться что у меня нет звезд от слова совсем. Мне правда очень стыдно, я подарю тебе еще тысячи звезд, но сейчас не могу. Прости за это, люблю тебя.",
  });

  await sendSequence(["ну вот", "я сказала слава богу",]);
  isBusy = false;

  const blush = await ask([
    { label: "ты умница", value: "no" },
    { label: "хршо", value: "late" },
    { label: "ты милая", value: "mine" },
  ]);

  isBusy = true;
  const blushReplies = {
    no: ["ни эта ты умница, цем цем цем"],
    late: ["цем"],
    mine: ["та блен што", "ни эта ти милая"],
  };
  await sendSequence(blushReplies[blush]);
  await sendSequence([
    "ладно",
    "теперь самое главное",
    "я не буду делать вид, что это просто сайт",
    "это не просто сайт",
    "это я пыталась дотянуться до тебя через экран",
    "и оставить свои прикоснования ",
    "потому что ты заслуживаешь не просто слова",
    "ты заслуживаешь целый маленький мир",
    "пусть даже он помещается в телефоне",
  ]);
  isBusy = false;

  const ready = await ask([
    { label: "я готова", value: "ready" },
    { label: "мне страшно, но да", value: "scared" },
    { label: "давай конец уже", value: "final" },
  ]);

  isBusy = true;
  const readyReplies = {
    ready: ["хорошо, кисонька"],
    scared: [ "давай вместе ссыкаться, держи меня за руку"],
    final: ["командует уже она"],
  };
  await sendSequence(readyReplies[ready]);
  await sendSequence(["последнее", "там самое важное", "открой, когда будешь готова"]);
  await createRevealMessage({
    title: "последнее",
    buttonLabel: "открыть, когда будешь готова",
     image: "./assets/lats-1.jpg?v=1",
    text:
      "с днем рождения, моя кисонька.<br>ты важна мне, а еще ты очень любима<br>ты не случайная в моей жизни.<br>мне очень повезло, что ты есть.<br> тебе уже 14 лет, почти взрослая <br>цем цем цем. <br> я очень очень рада что познакомилась с тобой, что ты есть и будешь. <br> я рада что у нас будет наше мы, наше время и наши моменты. <br> я очень очень рада что ты есть, пиши и звони мне в любой момент <br> люблю тебя сильно, бусинка "
  });
  await sendSequence(["вот", "теперь точно всё сказала", "хотя нет", "я бы могла еще часа три", "но сайт не резиновый", "почти"]);
  createFinalCard();
  clearReplies();
  isBusy = false;
};

run();
