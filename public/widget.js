// Widget de chat da Clientiva. Uso: <script src="https://clientiva-gold.vercel.app/widget.js" data-token="SEU_TOKEN" defer></script>
(function () {
  var s = document.currentScript;
  var token = s && s.getAttribute("data-token");
  if (!token || document.getElementById("clientiva-chat")) return;
  var base = new URL(s.src).origin;
  var cor = (s.getAttribute("data-cor") || "#781f3e");
  var box = document.createElement("div");
  box.id = "clientiva-chat";
  box.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:2147483000;font-family:system-ui,sans-serif";
  var frame = document.createElement("iframe");
  frame.src = base + "/chat/" + encodeURIComponent(token);
  frame.title = "Chat";
  frame.style.cssText = "display:none;width:340px;height:460px;max-width:calc(100vw - 40px);max-height:calc(100vh - 100px);border:0;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.25);background:#fff;margin-bottom:12px";
  var btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", "Abrir chat");
  btn.style.cssText = "display:block;margin-left:auto;width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;color:#fff;font-size:26px;box-shadow:0 6px 20px rgba(0,0,0,.25);background:" + cor;
  btn.textContent = "\u{1F4AC}";
  btn.onclick = function () {
    var aberto = frame.style.display === "block";
    frame.style.display = aberto ? "none" : "block";
    btn.textContent = aberto ? "\u{1F4AC}" : "\u00D7";
  };
  box.appendChild(frame); box.appendChild(btn);
  document.body.appendChild(box);
})();
