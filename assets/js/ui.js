(function () {
  "use strict";

  const SUPPORTED_FW = { 1302: 1, 1304: 1, 1350: 1, 1352: 1 };
  const AUTO_KEY = "b64x:auto";

  function detectPS4(ua) {
    const m = /PlayStation\s+4[\/ ](\d+)\.(\d+)/.exec(ua || navigator.userAgent || "");
    if (!m) return { key: null, fwnum: null, supported: false };
    var ms = parseInt(m[2], 16).toString(16);
    if (ms.length < 2) ms = "0" + ms;
    var key = m[1] + "." + ms;
    var fwnum = parseInt(m[1], 10) * 100 + parseInt(ms, 10);
    return {
      key: key,
      fwnum: fwnum,
      supported: SUPPORTED_FW[fwnum] === 1,
    };
  }

  function applyBadge(el, fw, forced) {
    if (!el) return;
    var dot = '<span class="b64x-dot"></span>';
    if (!fw.key) {
      el.className = "b64x-badge warn";
      el.innerHTML = dot + "<span>Navegador PC / Outro</span>";
      return;
    }
    if (fw.supported || forced) {
      el.className = "b64x-badge ok";
      el.innerHTML = dot + "<span>PS4 " + fw.key + "</span>";
      return;
    }
    el.className = "b64x-badge bad";
    el.innerHTML = dot + "<span>PS4 " + fw.key + " (Não suportado)</span>";
  }

  function isAutoMode() {
    try {
      var q = new URLSearchParams(location.search).get("auto");
      if (q === "0") return false;
      if (q === "1") return true;
      return localStorage.getItem(AUTO_KEY) !== "0";
    } catch (e) {
      return true;
    }
  }

  function setAutoMode(enabled) {
    try {
      localStorage.setItem(AUTO_KEY, enabled ? "1" : "0");
    } catch (e) {}
  }

  function enableActionNavigation() {
    function getItems() {
      return Array.prototype.slice
        .call(document.querySelectorAll(".b64x-btn, .b64x-pill-toggle"))
        .filter(function (el) {
          return el.offsetParent !== null && !el.disabled;
        });
    }

    var primary = document.querySelector(".b64x-btn-primary");
    if (primary && primary.offsetParent !== null) {
      try {
        primary.focus();
      } catch (e) {}
    }

    window.addEventListener("keydown", function (ev) {
      if (!ev || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var items = getItems();
      if (!items.length) return;

      if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
        ev.preventDefault();
        var i = items.indexOf(document.activeElement);
        items[(i + 1) % items.length].focus();
      } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
        ev.preventDefault();
        var j = items.indexOf(document.activeElement);
        items[(j <= 0 ? items.length : j) - 1].focus();
      }
    });
  }

  function copyText(text) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return false; }
      );
    }
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Promise.resolve(!!ok);
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function initRunnerUI() {
    var titleEl = document.getElementById("ui-title");
    var descEl = document.getElementById("ui-desc");
    var barEl = document.getElementById("ui-bar");
    var badgeEl = document.getElementById("fw-badge");
    var timerEl = document.getElementById("ui-timer");
    var stageEl = document.getElementById("ui-stage-label");
    var copyBtn = document.getElementById("btn-copy-log");
    var outEl = document.getElementById("out");
    var steps = {
      webkit: document.getElementById("step-webkit"),
      mem: document.getElementById("step-mem"),
      kernel: document.getElementById("step-kernel"),
      payload: document.getElementById("step-payload"),
    };

    var params = new URLSearchParams(location.search);
    var fw = detectPS4();
    applyBadge(badgeEl, fw, params.get("force") === "1");
    enableActionNavigation();

    var mascotEl = document.getElementById("b64x-mascot");
    var mascot = window.B64XMascot && mascotEl
      ? window.B64XMascot.mount(mascotEl, {
          expression: "pensando",
          colorA: "#4fa8ff",
          colorB: "#2a6ebd",
          size: 104,
        })
      : null;
    var confirmTimer = null;
    function mascotReact(name) {
      if (!mascot) return;
      if (confirmTimer) {
        clearTimeout(confirmTimer);
        confirmTimer = null;
      }
      mascot.setExpression(name);
      document.body.dataset.reaction = name;
    }
    function mascotStepDone() {
      if (!mascot) return;
      mascotReact("confirmado");
      confirmTimer = setTimeout(function () {
        mascot.setExpression("pensando");
        document.body.dataset.reaction = "pensando";
        confirmTimer = null;
      }, 900);
    }

    if (copyBtn && outEl) {
      copyBtn.addEventListener("click", function () {
        copyText(outEl.textContent || "").then(function (ok) {
          copyBtn.textContent = ok ? "Log Copiado!" : "Falha ao Copiar";
          setTimeout(function () {
            copyBtn.textContent = "Copiar Log";
          }, 1800);
        });
      });
    }

    var startTs = Date.now();
    var timerId = setInterval(function () {
      if (!timerEl) return;
      var sec = ((Date.now() - startTs) / 1000).toFixed(1);
      timerEl.textContent = sec + "s";
    }, 100);

    function stopTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      if (timerEl) {
        timerEl.textContent = ((Date.now() - startTs) / 1000).toFixed(1) + "s";
      }
    }

    var currentStage = 0;

    function setStep(activeKey, pct, title, desc, label) {
      var order = ["webkit", "mem", "kernel", "payload"];
      var idx = order.indexOf(activeKey);
      if (idx < currentStage && activeKey !== "fail") return;
      if (idx > currentStage) mascotStepDone();
      if (idx >= 0) currentStage = idx;

      for (var i = 0; i < order.length; i++) {
        var node = steps[order[i]];
        if (!node) continue;
        node.classList.remove("active", "done", "fail");
        if (i < idx) node.classList.add("done");
        else if (i === idx) node.classList.add("active");
      }

      if (barEl && typeof pct === "number") barEl.style.width = pct + "%";
      if (titleEl && title) titleEl.textContent = title;
      if (descEl && desc !== undefined) descEl.textContent = desc;
      if (stageEl && label) stageEl.textContent = label;
    }

    setStep("webkit", 12, "Inicializando B64X...", "Preparando estágio WebKit", "Etapa 1 de 4");

    window.addEventListener("keydown", function (ev) {
      if (!ev || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var k = (ev.key || "").toLowerCase();
      if (k === "l") {
        var q = new URLSearchParams(location.search);
        if (q.get("log") === "1") q.delete("log");
        else q.set("log", "1");
        var qs = q.toString();
        location.href = "jb.html" + (qs ? "?" + qs : "");
      } else if (k === "r") {
        location.reload();
      } else if (k === "h") {
        location.href = "index.html?auto=0";
      }
    });

    window.b64xUI = {
      onState: function (text, cls) {
        if (cls === "bad") {
          mascotReact("preocupado");
          stopTimer();
          if (titleEl) titleEl.textContent = "Falha na execução";
          if (descEl) descEl.textContent = text || "Reinicie o console";
        } else if (descEl && text) {
          descEl.textContent = text;
        }
      },

      onMark: function (tag) {
        if (!tag) return;
        if (tag === "FW" || tag === "FW-KTABLE") {
          setStep("webkit", 18, "Executando WebKit...", "Verificando tabela de offsets", "Etapa 1 de 4");
        } else if (tag === "PRIMITIVE-OK" || tag === "BASES") {
          setStep("mem", 42, "Memória mapeada", "Estabelecendo acesso ao kernel", "Etapa 2 de 4");
        } else if (
          tag === "PR-CFG" ||
          tag === "WORKERS-PINNED" ||
          tag === "PIN-SPLIT" ||
          tag === "PIN-ONE-CORE"
        ) {
          setStep("kernel", 64, "Explorando Kernel...", "Sincronizando workers e RVAs", "Etapa 3 de 4");
        } else if (tag === "KPATCH-MAP" || tag === "KPATCH-COPY") {
          setStep("payload", 82, "Aplicando Kernel Patch...", "Preparando ambiente HEN", "Etapa 4 de 4");
        } else if (tag === "PAYLOAD-MAP" || tag === "PAYLOAD-COPY" || tag === "PAYLOAD-RUN") {
          setStep("payload", 94, "Carregando GoldHEN...", "Iniciando payload na memória", "Etapa 4 de 4");
        } else if (tag === "PAYLOAD-RUNNING") {
          mascotReact("feliz");
          stopTimer();
          setStep("payload", 100, "GoldHEN Carregado!", "Tudo pronto — bom jogo", "Concluído");
          if (steps.payload) {
            steps.payload.classList.remove("active");
            steps.payload.classList.add("done");
          }
        } else if (tag === "THREW") {
          mascotReact("preocupado");
          stopTimer();
          if (titleEl) titleEl.textContent = "Erro durante o exploit";
          if (descEl) descEl.textContent = "Reinicie o console e tente novamente";
        }
      },

      onFinish: function (ok) {
        stopTimer();
        if (ok) {
          mascotReact("feliz");
          setStep("payload", 100, "GoldHEN Ativo!", "Exploit concluído com sucesso", "Concluído");
          if (steps.payload) {
            steps.payload.classList.remove("active");
            steps.payload.classList.add("done");
          }
        } else {
          mascotReact("preocupado");
          var order = ["webkit", "mem", "kernel", "payload"];
          var active = steps[order[currentStage]];
          if (active) {
            active.classList.remove("active");
            active.classList.add("fail");
          }
          if (stageEl) stageEl.textContent = "Interrompido";
          if (titleEl) titleEl.textContent = "Exploit não concluído";
          if (descEl) descEl.textContent = "Reinicie o console ou abra o Modo Log";
        }
      },
    };
  }

  window.B64X = {
    SUPPORTED_FW: SUPPORTED_FW,
    detectPS4: detectPS4,
    applyBadge: applyBadge,
    isAutoMode: isAutoMode,
    setAutoMode: setAutoMode,
    enableActionNavigation: enableActionNavigation,
    copyText: copyText,
    initRunnerUI: initRunnerUI,
  };
})();
