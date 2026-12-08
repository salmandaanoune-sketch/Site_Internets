document.addEventListener("DOMContentLoaded", () => {
    const liens = document.querySelectorAll(".nav-liens a");
    const page = window.location.pathname.split("/").pop() || "index.html";
    liens.forEach(a => {
        if (a.getAttribute("href") === page) a.classList.add("actif");
    });

    const zoneSession = document.getElementById("nav-session");
    if (zoneSession) {
        const connecte = localStorage.getItem("acb_session");
        if (connecte) {
            zoneSession.innerHTML = '<a href="compte.html" class="btn btn-petit">Mon compte</a>';
        } else {
            zoneSession.innerHTML = '<a href="connexion.html" class="btn btn-petit btn-secondaire">Se connecter</a> <a href="inscription.html" class="btn btn-petit">Créer un compte</a>';
        }
    }

    const boutonMenu = document.querySelector(".nav-burger");
    const nav = document.querySelector(".nav-liens");
    if (boutonMenu && nav) {
        boutonMenu.addEventListener("click", () => nav.classList.toggle("ouvert"));
    }

    const formulaireContact = document.getElementById("form-contact");
    if (formulaireContact) {
        formulaireContact.addEventListener("submit", (e) => {
            e.preventDefault();
            const confirmation = document.getElementById("contact-confirmation");
            formulaireContact.reset();
            if (confirmation) {
                confirmation.hidden = false;
                confirmation.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        });
    }
});
