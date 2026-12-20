
// =====================================
// 画面
// =====================================

const titleScreen = document.querySelector("#title-screen");
const settingsScreen = document.querySelector("#settings-screen");
const difficultyScreen = document.querySelector("#difficulty-screen");
const battleScreen = document.querySelector("#battle-screen");
const clearScreen = document.querySelector("#clear-screen");

const battleLog = document.querySelector("#battle-log");
const resetButton = document.querySelector("#reset-button");

document.querySelector("#start-button").addEventListener("click", () => {
    titleScreen.classList.add("hidden");
    difficultyScreen.classList.remove("hidden");
});

document.querySelector("#battle-start-button")
    .addEventListener("click", startGame);


// =====================================
// 難易度
// =====================================

let difficulty = "hard";

const difficultyNames = {
    hard: "HARD",
    veryHard: "VERY HARD",
    nightmare: "NIGHTMARE"
};

document.querySelectorAll(".difficulty-button").forEach(button => {
    button.addEventListener("click", () => {
        difficulty = button.dataset.difficulty;

        applyDifficultySettings();

        difficultyScreen.classList.add("hidden");
        settingsScreen.classList.remove("hidden");
    });
});


// =====================================
// イベント設定
// =====================================

const eventSettings = {
    miracle: document.querySelector("#event-miracle"),
    absorb: document.querySelector("#event-absorb"),
    nightmare: document.querySelector("#event-nightmare"),
    badluck: document.querySelector("#event-badluck"),
    rebirth: document.querySelector("#event-rebirth"),
    barrier: document.querySelector("#event-barrier")
};

const eventNames = {
    miracle: "奇跡",
    absorb: "吸収",
    nightmare: "悪夢",
    badluck: "悪運",
    rebirth: "再生",
    barrier: "結界"
};

const eventDescriptions = {
    miracle: "次の攻撃ダメージが2倍！",
    absorb: "次の攻撃ダメージの半分を回復！",
    nightmare: "次の敵行動が2回繰り返される！",
    badluck: "次の必殺返しが無効になる！",
    rebirth: "両者のHPが30回復！",
    barrier: "次のターンは両者の被ダメージが半減！"
};

let activeEvents = {};


// =====================================
// 難易度によるイベント設定変更
// =====================================

function applyDifficultySettings() {
    for (const key in eventSettings) {
        const checkbox = eventSettings[key];
        const label = checkbox.closest(".event-option");
        const description = label.querySelector("small");

        checkbox.disabled = false;
        label.classList.remove("is-locked", "is-unavailable");

        description.textContent = eventDescriptions[key];
    }

    if (difficulty === "hard") return;

    // VERY HARD：悪夢・悪運を強制ON
    ["nightmare", "badluck"].forEach(key => {
        const checkbox = eventSettings[key];
        const label = checkbox.closest(".event-option");

        checkbox.checked = true;
        checkbox.disabled = true;

        label.classList.add("is-locked");
        label.querySelector("small").textContent =
            eventDescriptions[key] + " 【強制ON】";
    });

    // NIGHTMARE：奇跡・吸収を禁止
    if (difficulty === "nightmare") {
        ["miracle", "absorb"].forEach(key => {
            const checkbox = eventSettings[key];
            const label = checkbox.closest(".event-option");

            checkbox.checked = false;
            checkbox.disabled = true;

            label.classList.add("is-unavailable");
            label.querySelector("small").textContent =
                "× この難易度では使用不可";
        });
    }
}


// =====================================
// リセット
// =====================================

function returnToTitle() {
    titleScreen.classList.remove("hidden");
    settingsScreen.classList.add("hidden");
    difficultyScreen.classList.add("hidden");
    battleScreen.classList.add("hidden");
    clearScreen.classList.add("hidden");

    resetButton.classList.add("hidden");
    setButtonsEnabled(false);
}

resetButton.addEventListener("click", returnToTitle);

document.querySelector("#retry-button")
    .addEventListener("click", returnToTitle);


// =====================================
// 戦闘ログ
// =====================================

function showMessage(message) {
    const line = document.createElement("p");
    line.textContent = message;

    battleLog.appendChild(line);

    while (battleLog.children.length > 3) {
        battleLog.removeChild(battleLog.firstElementChild);
    }

    battleLog.scrollTop = battleLog.scrollHeight;
}


// =====================================
// ステータス
// =====================================

const HERO_MAX_HP = 150;
const HERO_BASE_ATTACK = 30;

let heroHP;
let heroAttack;
let magicCount;
let focusReady;

let monsterHP;
let monsterAttack;
let monsterForm;
let monsterRevived;

let counterReady;
let counterFailCount;
let monsterDefending;

let busy;
let gameOver;

let pendingSpecial;
let nightmarePending;

let miracleReady;
let absorbReady;
let badluckReady;
let barrierReady;

let currentPlayerDamage = 0;
let turnCount = 0;

const heroHPText = document.querySelector("#hero-hp");
const heroAttackText = document.querySelector("#hero-attack");
const monsterHPText = document.querySelector("#monster-hp");
const monsterFormText = document.querySelector("#monster-form");
const focusStatusText = document.querySelector("#focus-status");
const currentDifficultyText = document.querySelector("#current-difficulty");

const buttons = document.querySelectorAll(".commands button");

function setButtonsEnabled(enabled) {
    buttons.forEach(button => button.disabled = !enabled);
}


// =====================================
// ゲーム開始
// =====================================

function startGame() {
    heroHP = HERO_MAX_HP;
    heroAttack = HERO_BASE_ATTACK;
    magicCount = 0;
    focusReady = false;

    monsterHP = 200;
    monsterAttack = 25;
    monsterForm = 1;
    monsterRevived = false;

    counterReady = false;
    counterFailCount = 0;
    monsterDefending = false;

    busy = false;
    gameOver = false;

    pendingSpecial = null;
    nightmarePending = false;

    miracleReady = false;
    absorbReady = false;
    badluckReady = false;
    barrierReady = false;

    currentPlayerDamage = 0;
    turnCount = 0;

    for (const key in eventSettings) {
        activeEvents[key] = eventSettings[key].checked;
    }

    battleLog.innerHTML = "";

    titleScreen.classList.add("hidden");
    settingsScreen.classList.add("hidden");
    difficultyScreen.classList.add("hidden");
    clearScreen.classList.add("hidden");
    battleScreen.classList.remove("hidden");

    resetButton.classList.remove("hidden");

    currentDifficultyText.textContent = difficultyNames[difficulty];

    updateScreen();
    showMessage(`${difficultyNames[difficulty]}で戦闘開始！`);

    beginPlayerTurn();
}


// =====================================
// 最大HP
// =====================================

function monsterMaxHP() {
    return monsterForm === 3 ? 50 : 200;
}


// =====================================
// 画面更新
// =====================================

function updateScreen() {
    heroHPText.textContent = `HP：${heroHP} / ${HERO_MAX_HP}`;
    heroAttackText.textContent = `攻撃力：${heroAttack}`;

    monsterHPText.textContent =
        `HP：${monsterHP} / ${monsterMaxHP()}`;

    const forms = {
        1: "第1形態：通常",
        2: "第2形態：覚醒",
        3: "第3形態：最終"
    };

    monsterFormText.textContent = forms[monsterForm];

    focusStatusText.textContent =
        focusReady ? "集中：次の攻撃1.5倍" : "";
}


// =====================================
// イベント発動
// =====================================

function activateEvent(event) {
    showMessage(`【${eventNames[event]}】${eventDescriptions[event]}`);

    switch (event) {
        case "miracle":
            miracleReady = true;
            break;

        case "absorb":
            absorbReady = true;
            break;

        case "nightmare":
            nightmarePending = true;
            break;

        case "badluck":
            badluckReady = true;
            break;

        case "rebirth": {
            const beforeHero = heroHP;
            const beforeMonster = monsterHP;

            heroHP = Math.min(HERO_MAX_HP, heroHP + 30);
            monsterHP = Math.min(monsterMaxHP(), monsterHP + 30);

            showMessage(
                `勇者HP +${heroHP - beforeHero} / スライムHP +${monsterHP - beforeMonster}`
            );
            break;
        }

        case "barrier":
            barrierReady = true;
            break;
    }

    updateScreen();
}


// =====================================
// 通常イベント抽選
// =====================================

function drawNormalEvent() {
    let available = Object.keys(activeEvents)
        .filter(key => activeEvents[key]);

    if (difficulty === "nightmare") {
        available = available.filter(
            key => key !== "miracle" && key !== "absorb"
        );
    }

    if (available.length === 0) return;

    if (Math.random() >= 1 / 3) {
        showMessage("通常イベントは発生しなかった。");
        return;
    }

    const event = available[
        Math.floor(Math.random() * available.length)
    ];

    activateEvent(event);
}


// =====================================
// 難易度専用イベント抽選
// =====================================

function drawDifficultyEvent() {
    if (difficulty === "hard") return;

    if (Math.random() >= 0.5) {
        showMessage("難易度イベントは発生しなかった。");
        return;
    }

    const event = Math.random() < 0.5
        ? "badluck"
        : "nightmare";

    activateEvent(event);
}


// =====================================
// 主人公のターン
// =====================================

function beginPlayerTurn() {
    if (gameOver) return;

    turnCount++;

    busy = true;
    setButtonsEnabled(false);

    drawNormalEvent();
    drawDifficultyEvent();

    updateScreen();

    setTimeout(() => {
        if (!gameOver) {
            busy = false;
            setButtonsEnabled(true);
        }
    }, 700);
}


// =====================================
// 形態変化
// =====================================

function checkFormChange() {
    if (monsterForm === 1 && monsterHP <= 100 && monsterHP > 0) {
        monsterForm = 2;
        showMessage("スライムが覚醒した！");
        updateScreen();
    }
}


// =====================================
// ダメージ処理
// =====================================

function receiveHeroDamage(damage) {
    if (barrierReady) {
        damage = Math.ceil(damage / 2);
    }

    heroHP = Math.max(0, heroHP - damage);
    return damage;
}

function receiveMonsterDamage(damage) {
    if (barrierReady) {
        damage = Math.ceil(damage / 2);
    }

    if (monsterDefending) {
        damage = Math.ceil(damage * 0.2);
        monsterDefending = false;
    }

    monsterHP = Math.max(0, monsterHP - damage);

    checkFormChange();

    return damage;
}


// =====================================
// クリア画面
// =====================================

function showClearScreen() {
    battleScreen.classList.add("hidden");
    clearScreen.classList.remove("hidden");

    document.querySelector("#clear-message").textContent =
        `${difficultyNames[difficulty]}クリアおめでとう！！`;

    document.querySelector("#clear-difficulty").textContent =
        `難易度：${difficultyNames[difficulty]}`;

    document.querySelector("#clear-monster").textContent =
        "撃破した敵：スライム";

    document.querySelector("#clear-hp").textContent =
        `残りHP：${heroHP} / ${HERO_MAX_HP}`;

    document.querySelector("#clear-turns").textContent =
        `経過ターン：${turnCount}`;

    resetButton.classList.remove("hidden");
}


// =====================================
// 勝敗判定
// =====================================

function checkVictory() {
    if (monsterHP <= 0) {
        if (!monsterRevived) {
            monsterRevived = true;
            monsterForm = 3;
            monsterHP = 50;
            monsterAttack = 10;

            pendingSpecial = null;

            showMessage("スライムが蘇生した！最終形態！");
            updateScreen();

            return false;
        }

        monsterHP = 0;
        updateScreen();

        showMessage("スライムを倒した！勇者の勝利！");

        gameOver = true;
        setButtonsEnabled(false);

        showClearScreen();

        return true;
    }

    if (heroHP <= 0) {
        heroHP = 0;
        updateScreen();

        showMessage("勇者は倒れてしまった……");

        gameOver = true;
        setButtonsEnabled(false);

        return true;
    }

    return false;
}


// =====================================
// 攻撃ダメージ計算
// =====================================

function calculatePlayerDamage(baseDamage) {
    let damage = baseDamage;

    if (focusReady) {
        damage = Math.floor(damage * 1.5);
        focusReady = false;
    }

    if (miracleReady) {
        damage *= 2;
        miracleReady = false;
    }

    return damage;
}


// =====================================
// 吸収
// =====================================

function applyAbsorb(damage) {
    if (!absorbReady) return "";

    const before = heroHP;

    heroHP = Math.min(
        HERO_MAX_HP,
        heroHP + Math.floor(damage / 2)
    );

    const recovery = heroHP - before;

    absorbReady = false;

    return ` HPが${recovery}回復！`;
}


// =====================================
// 通常攻撃
// =====================================

function playerAttack() {
    if (busy || gameOver) return;

    busy = true;
    setButtonsEnabled(false);

    let damage = calculatePlayerDamage(heroAttack);
    damage = receiveMonsterDamage(damage);

    const recovery = applyAbsorb(damage);

    heroAttack = HERO_BASE_ATTACK;

    showMessage(`勇者の攻撃！ ${damage}ダメージ！${recovery}`);

    updateScreen();

    setTimeout(() => {
        if (!checkVictory()) {
            enemyTurn(damage, "attack");
        }
    }, 800);
}


// =====================================
// 魔法
// =====================================

function useMagic() {
    if (busy || gameOver) return;

    busy = true;
    setButtonsEnabled(false);

    heroAttack += 10;
    magicCount++;

    showMessage("勇者は攻撃力を上げる魔法を使った！");
    updateScreen();

    enemyTurn(0, "magic");
}


// =====================================
// 集中
// =====================================

function useFocus() {
    if (busy || gameOver) return;

    busy = true;
    setButtonsEnabled(false);

    focusReady = true;

    showMessage("勇者は集中した！次の攻撃が1.5倍！");
    updateScreen();

    enemyTurn(0, "focus");
}


// =====================================
// 回復
// =====================================

function useHeal() {
    if (busy || gameOver) return;

    busy = true;
    setButtonsEnabled(false);

    const before = heroHP;

    heroHP = Math.min(HERO_MAX_HP, heroHP + 30);

    showMessage(`勇者は回復した！ HPが${heroHP - before}回復！`);
    updateScreen();

    enemyTurn(0, "heal");
}


// =====================================
// 願望攻撃
// =====================================

function useWish() {
    if (busy || gameOver) return;

    busy = true;
    setButtonsEnabled(false);

    const multiplier = Math.random() < 0.5 ? 0.5 : 1.5;

    let damage = Math.floor(heroAttack * multiplier);

    damage = calculatePlayerDamage(damage);
    damage = receiveMonsterDamage(damage);

    const recovery = applyAbsorb(damage);

    heroAttack = HERO_BASE_ATTACK;

    showMessage(`勇者の願望攻撃！ ${damage}ダメージ！${recovery}`);
    updateScreen();

    setTimeout(() => {
        if (!checkVictory()) {
            enemyTurn(damage, "attack");
        }
    }, 800);
}


// =====================================
// 必殺返し
// =====================================

function useCounter() {
    if (busy || gameOver) return;

    busy = true;
    setButtonsEnabled(false);

    counterReady = true;
    focusReady = false;
    heroAttack = HERO_BASE_ATTACK;

    showMessage("勇者は必殺返しの構えをとった！");
    updateScreen();

    enemyTurn(0, "counter");
}


// =====================================
// 敵の行動選択
// =====================================

function chooseMonsterAction() {
    const random = Math.random();

    if (monsterForm === 3) {
        if (random < 0.25) return "attack";
        if (random < 0.60) return "special";
        if (random < 0.75) return "defend";
        if (random < 0.84) return "lv1";
        if (random < 0.92) return "lv2";
        return "lv3";
    }

    if (monsterForm === 2) {
        if (random < 0.25) return "attack";
        if (random < 0.55) return "special";
        if (random < 0.70) return "defend";
        if (random < 0.80) return "lv1";
        if (random < 0.90) return "lv2";
        return "lv3";
    }

    if (magicCount >= 2) {
        if (random < 0.30) return "attack";
        if (random < 0.55) return "special";
        if (random < 0.80) return "defend";
        if (random < 0.87) return "lv1";
        if (random < 0.94) return "lv2";
        return "lv3";
    }

    if (random < 0.35) return "attack";
    if (random < 0.55) return "special";
    if (random < 0.70) return "defend";
    if (random < 0.80) return "lv1";
    if (random < 0.90) return "lv2";
    return "lv3";
}


// =====================================
// 特殊行動の予告
// =====================================

function prepareSpecial(type, damage) {
    pendingSpecial = {
        type: type,
        damageReceived: damage
    };

    showMessage(`スライムは？？？${type.slice(2)}の構えをとった！`);
}


// =====================================
// 特殊行動の解決
// =====================================

function resolveSpecial(playerAction) {
    const special = pendingSpecial;
    pendingSpecial = null;

    if (special.type === "lv1") {
        if (playerAction === "magic") {
            showMessage("？？？Lv1は魔法によって不発になった！");
        } else {
            const damage = heroHP % 10;
            const received = receiveHeroDamage(damage);
            showMessage(`？？？Lv1！ ${received}ダメージ！`);
        }
    }

    if (special.type === "lv2") {
        const damage = counterFailCount * 10;
        const received = receiveHeroDamage(damage);
        showMessage(`？？？Lv2！ ${received}ダメージ！`);
    }

    if (special.type === "lv3") {
        if (playerAction !== "attack") {
            const recovery = special.damageReceived * 2 + 10;

            monsterHP = Math.min(
                monsterMaxHP(),
                monsterHP + recovery
            );

            showMessage(`？？？Lv3！ スライムが${recovery}回復！`);
        } else {
            showMessage("？？？Lv3を阻止した！");
        }
    }

    updateScreen();
}


// =====================================
// 敵行動の実行
// =====================================

function executeMonsterAction(action) {
    if (action === "attack") {
        const received = receiveHeroDamage(monsterAttack);
        showMessage(`スライムの攻撃！ ${received}ダメージ！`);
    }

    if (action === "special") {
        const damage = monsterAttack * 2;

        if (counterReady && !badluckReady) {
            const received = receiveHeroDamage(Math.ceil(damage / 2));
            const reflected = receiveMonsterDamage(Math.floor(damage / 2));

            counterReady = false;

            showMessage(
                `必殺返し成功！ ${received}ダメージを受け、${reflected}ダメージ反射！`
            );
        } else {
            const received = receiveHeroDamage(damage);
            counterReady = false;

            showMessage(`スライムの必殺攻撃！ ${received}ダメージ！`);
        }
    }

    if (action === "defend") {
        monsterDefending = true;
        showMessage("スライムは防御の構えをとった！");
    }

    if (action === "nothing") {
        showMessage("スライムは何もしなかった！");
    }

    if (["lv1", "lv2", "lv3"].includes(action)) {
        prepareSpecial(action, currentPlayerDamage);
    }

    updateScreen();
}


// =====================================
// 敵のターン
// =====================================

function enemyTurn(playerDamage, playerAction) {
    if (checkVictory()) return;

    currentPlayerDamage = playerDamage;

    setTimeout(() => {
        if (pendingSpecial) {
            resolveSpecial(playerAction);

            if (counterReady) {
                counterFailCount++;
                counterReady = false;
            }

            if (!checkVictory()) {
                finishEnemyTurn();
            }

            return;
        }

        const nightmare = nightmarePending;
        nightmarePending = false;

        const action = nightmare
            ? ["attack", "special", "nothing"][
                Math.floor(Math.random() * 3)
            ]
            : chooseMonsterAction();

        if (counterReady && action !== "special") {
            counterFailCount++;
        }

        executeMonsterAction(action);

        if (nightmare && !gameOver) {
            setTimeout(() => {
                executeMonsterAction(action);

                counterReady = false;

                if (!checkVictory()) {
                    finishEnemyTurn();
                }
            }, 800);
        } else {
            counterReady = false;

            if (!checkVictory()) {
                finishEnemyTurn();
            }
        }
    }, 800);
}


// =====================================
// ターン終了
// =====================================

function finishEnemyTurn() {
    if (gameOver) return;

    counterReady = false;
    badluckReady = false;
    barrierReady = false;

    updateScreen();

    beginPlayerTurn();
}


// =====================================
// ボタン設定
// =====================================

document.querySelector("#attack-button")
    .addEventListener("click", playerAttack);

document.querySelector("#magic-button")
    .addEventListener("click", useMagic);

document.querySelector("#counter-button")
    .addEventListener("click", useCounter);

document.querySelector("#focus-button")
    .addEventListener("click", useFocus);

document.querySelector("#heal-button")
    .addEventListener("click", useHeal);

document.querySelector("#wish-button")
    .addEventListener("click", useWish);


// =====================================
// 初期表示
// =====================================

setButtonsEnabled(false);
updateScreen();
