const DATA_URL = "../../data/money/cartes-bancaires.json";
const LS_DB = "acb_cartes_bancaires_v1";
const LS_SESSION = "acb_session";

let ACB_DB = null;

async function chargerDB() {
    if (ACB_DB) return ACB_DB;
    let base = null;
    try {
        const reponse = await fetch(DATA_URL);
        if (reponse.ok) base = await reponse.json();
    } catch (e) {
        console.warn("Impossible de charger cartes-bancaires.json : ", e);
    }
    const local = localStorage.getItem(LS_DB);
    if (local) {
        ACB_DB = JSON.parse(local);
        if (base) {
            ACB_DB.banques = base.banques;
            ACB_DB.cartes = base.cartes;
            ACB_DB.parametres = base.parametres;
        }
    } else {
        ACB_DB = base || { meta: {}, banques: [], cartes: CARTES_BANCAIRES, parametres: {}, utilisateurs: [] };
    }
    sauverDB();
    return ACB_DB;
}

function sauverDB() {
    localStorage.setItem(LS_DB, JSON.stringify(ACB_DB));
}

function sessionActive() {
    return localStorage.getItem(LS_SESSION);
}

function utilisateurCourant() {
    const id = sessionActive();
    if (!id || !ACB_DB) return null;
    return ACB_DB.utilisateurs.find(u => u.id === id) || null;
}

function majUtilisateur() {
    sauverDB();
}

function deconnexion() {
    localStorage.removeItem(LS_SESSION);
    window.location.href = "connexion.html";
}

function genererCode12() {
    let code = "";
    for (let i = 0; i < 12; i++) code += Math.floor(Math.random() * 10);
    return code;
}

function genererCode3() {
    return String(Math.floor(Math.random() * 1000)).padStart(3, "0");
}

function genererCodeConfirmation() {
    let lettres = "";
    for (let i = 0; i < 3; i++) {
        lettres += "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[Math.floor(Math.random() * 26)];
    }
    return lettres + String(Math.floor(Math.random() * 1000)).padStart(3, "0");
}

function nouvelId(prefixe) {
    return prefixe + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function ajouterOperation(u, libelle, montant, categorie) {
    u.operations.unshift({
        id: nouvelId("op"),
        date: new Date().toISOString(),
        libelle: libelle,
        montant: Math.round(montant * 100) / 100,
        categorie: categorie
    });
    if (u.operations.length > 100) u.operations.length = 100;
}

function anneeEcoulee(dateIso) {
    return (Date.now() - new Date(dateIso).getTime()) >= 365.25 * 24 * 3600 * 1000;
}

function traiterInteretsEpargne(u) {
    const taux = (ACB_DB.parametres && ACB_DB.parametres.epargne && ACB_DB.parametres.epargne.tauxInteretAnnuel) || 3.2;
    let modifie = false;
    for (const ep of u.epargnes) {
        while (anneeEcoulee(ep.datePlacement)) {
            const interet = ep.montant * taux / 100;
            ep.montant += interet;
            ep.interetsCumules = (ep.interetsCumules || 0) + interet;
            ep.datePlacement = new Date(new Date(ep.datePlacement).getTime() + 365.25 * 24 * 3600 * 1000).toISOString();
            ajouterOperation(u, "Intérêts de l'épargne (+" + taux + "%)", interet, "epargne");
            modifie = true;
        }
    }
    if (modifie) majUtilisateur();
}

function exporterDonnees() {
    const blob = new Blob([JSON.stringify(ACB_DB, null, 4)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cartes-bancaires.json";
    a.click();
    URL.revokeObjectURL(a.href);
}

function protegerPage() {
    if (!sessionActive()) {
        window.location.href = "connexion.html";
    }
}
