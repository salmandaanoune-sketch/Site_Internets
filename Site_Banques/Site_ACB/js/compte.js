let u = null;
let codeDebloque = false;
let minuteriesCode = [];

document.addEventListener("DOMContentLoaded", async () => {
    protegerPage();
    await chargerDB();
    u = utilisateurCourant();
    if (!u) { deconnexion(); return; }
    traiterInteretsEpargne(u);

    document.querySelectorAll(".onglet").forEach(btn => {
        btn.addEventListener("click", () => afficherOnglet(btn.dataset.onglet));
    });
    document.getElementById("btn-deconnexion").addEventListener("click", deconnexion);
    document.getElementById("btn-export").addEventListener("click", exporterDonnees);

    initProfil();
    initEpargne();
    initPret();
    initCarte();
    afficherOnglet("accueil");
});

function afficherOnglet(nom) {
    document.querySelectorAll(".onglet").forEach(b => b.classList.toggle("actif", b.dataset.onglet === nom));
    document.querySelectorAll(".panneau").forEach(p => p.hidden = p.id !== "panneau-" + nom);
    if (nom === "accueil") rendreAccueil();
    if (nom === "profil") rendreProfil();
    if (nom === "epargne") rendreEpargne();
    if (nom === "pret") rendrePret();
    if (nom === "carte") rendreCarte();
    if (nom === "changer") rendreChangement();
}

function infoCarte() {
    return carteParType(u.carte);
}

/* ---------- Accueil ---------- */

function rendreAccueil() {
    const d = deviseParCode(u.devise);
    document.getElementById("accueil-bonjour").textContent = "Bonjour " + u.prenom + " " + u.nom;
    document.getElementById("accueil-solde").textContent = formaterMontant(u.solde, u.devise);
    const totalEpargne = u.epargnes.reduce((s, e) => s + e.montant, 0);
    document.getElementById("accueil-epargne").textContent = formaterMontant(totalEpargne, u.devise);
    const carte = infoCarte();
    document.getElementById("accueil-carte").textContent = carte.type + " · plafond " + formaterMontant(carte.plafond30j, u.devise) + " / 30 j";

    const liste = document.getElementById("accueil-operations");
    liste.innerHTML = "";
    const dernieres = u.operations.slice(0, 10);
    if (dernieres.length === 0) {
        liste.innerHTML = '<li class="vide">Aucune opération pour le moment.</li>';
    }
    dernieres.forEach(op => {
        const li = document.createElement("li");
        li.className = "operation " + (op.montant >= 0 ? "credit" : "debit");
        li.innerHTML =
            '<span class="op-libelle">' + echapper(op.libelle) + '</span>' +
            '<span class="op-date">' + new Date(op.date).toLocaleDateString("fr-FR") + '</span>' +
            '<span class="op-montant">' + (op.montant >= 0 ? "+" : "") + formaterMontant(op.montant, u.devise) + '</span>';
        liste.appendChild(li);
    });
}

function echapper(texte) {
    const div = document.createElement("div");
    div.textContent = texte;
    return div.innerHTML;
}

/* ---------- Profil ---------- */

function initProfil() {
    document.getElementById("form-profil").addEventListener("submit", (e) => {
        e.preventDefault();
        u.nom = document.getElementById("pr-nom").value.trim();
        u.prenom = document.getElementById("pr-prenom").value.trim();
        u.dateNaissance = document.getElementById("pr-naissance").value;
        u.email = document.getElementById("pr-email").value.trim();
        u.pays = document.getElementById("pr-pays").value.trim();
        u.continent = document.getElementById("pr-continent").value;
        u.devise = document.getElementById("pr-devise").value;
        if (document.getElementById("pr-motdepasse").value) {
            u.motDePasse = document.getElementById("pr-motdepasse").value;
        }
        majUtilisateur();
        document.getElementById("profil-message").textContent = "Informations enregistrées.";
        setTimeout(() => document.getElementById("profil-message").textContent = "", 3000);
        rendreAccueil();
    });
}

function rendreProfil() {
    document.getElementById("pr-nom").value = u.nom;
    document.getElementById("pr-prenom").value = u.prenom;
    document.getElementById("pr-naissance").value = u.dateNaissance;
    document.getElementById("pr-email").value = u.email;
    document.getElementById("pr-pays").value = u.pays;
    document.getElementById("pr-continent").value = u.continent;
    document.getElementById("pr-devise").value = u.devise;
    document.getElementById("pr-identifiant").value = u.identifiant;
    document.getElementById("pr-code12").value = u.code12;
    document.getElementById("pr-code3").value = u.code3;
    document.getElementById("pr-solde").value = formaterMontant(u.solde, u.devise);
}

/* ---------- Épargne ---------- */

function initEpargne() {
    document.getElementById("form-epargne").addEventListener("submit", (e) => {
        e.preventDefault();
        const message = document.getElementById("epargne-message");
        const carte = infoCarte();
        if (u.epargnes.length >= carte.nbEpargnes) {
            message.textContent = "Votre " + carte.type + " autorise " + carte.nbEpargnes + " épargne(s) maximum.";
            return;
        }
        const montant = parseFloat(document.getElementById("ep-montant").value);
        const parametres = ACB_DB.parametres.epargne;
        if (isNaN(montant) || montant < parametres.placementMinimum || montant > parametres.placementMaximum) {
            message.textContent = "Le placement doit être entre " + parametres.placementMinimum + " € et " +
                parametres.placementMaximum.toLocaleString("fr-FR") + " €.";
            return;
        }
        u.solde -= montant;
        u.epargnes.push({
            id: nouvelId("ep"),
            montant: montant,
            datePlacement: new Date().toISOString(),
            interetsCumules: 0
        });
        ajouterOperation(u, "Placement à l'épargne", -montant, "epargne");
        majUtilisateur();
        message.textContent = "Placement de " + montant.toLocaleString("fr-FR") + " € effectué.";
        document.getElementById("ep-montant").value = "";
        rendreEpargne();
        rendreAccueil();
    });
}

function rendreEpargne() {
    const carte = infoCarte();
    const parametres = ACB_DB.parametres.epargne;
    document.getElementById("epargne-regles").textContent =
        "Placement de " + parametres.placementMinimum + " € à " + parametres.placementMaximum.toLocaleString("fr-FR") +
        " € · " + parametres.tauxInteretAnnuel + "% par année écoulée · retrait possible à tout moment · " +
        carte.nbEpargnes + " épargne(s) avec votre " + carte.type + ".";

    const conteneur = document.getElementById("epargne-liste");
    conteneur.innerHTML = "";
    if (u.epargnes.length === 0) {
        conteneur.innerHTML = '<p class="vide">Aucune épargne en cours.</p>';
        return;
    }
    u.epargnes.forEach(ep => {
        const dureeJours = Math.floor((Date.now() - new Date(ep.datePlacement)) / 86400000);
        const carteDiv = document.createElement("div");
        carteDiv.className = "epargne-item";
        carteDiv.innerHTML =
            '<div><strong>' + formaterMontant(ep.montant, u.devise) + '</strong><br>' +
            '<small>Placé depuis ' + dureeJours + ' jour(s) · intérêts cumulés : ' +
            formaterMontant(ep.interetsCumules || 0, u.devise) + '</small></div>';
        const bouton = document.createElement("button");
        bouton.className = "btn btn-secondaire";
        bouton.textContent = "Récupérer";
        bouton.addEventListener("click", () => retirerEpargne(ep.id));
        carteDiv.appendChild(bouton);
        conteneur.appendChild(carteDiv);
    });
}

function retirerEpargne(id) {
    const ep = u.epargnes.find(e => e.id === id);
    if (!ep) return;
    u.solde += ep.montant;
    ajouterOperation(u, "Retrait de l'épargne", ep.montant, "epargne");
    u.epargnes = u.epargnes.filter(e => e.id !== id);
    majUtilisateur();
    rendreEpargne();
    rendreAccueil();
}

/* ---------- Prêt ---------- */

function initPret() {
    document.getElementById("form-pret").addEventListener("submit", (e) => {
        e.preventDefault();
        const message = document.getElementById("pret-message");
        const carte = infoCarte();
        const montant = parseFloat(document.getElementById("pret-montant").value);
        if (isNaN(montant) || montant <= 0) {
            message.textContent = "Montant invalide.";
            return;
        }
        if (montant <= carte.empruntMaxSansDossier) {
            u.solde += montant;
            u.prets.push({
                id: nouvelId("pr"),
                montant: montant,
                taux: carte.tauxEmprunt,
                date: new Date().toISOString(),
                statut: "accorde"
            });
            ajouterOperation(u, "Prêt accordé (" + montant.toLocaleString("fr-FR") + " € à " + carte.tauxEmprunt + "%)", montant, "pret");
            majUtilisateur();
            message.textContent = "Prêt de " + montant.toLocaleString("fr-FR") + " € accordé à " + carte.tauxEmprunt + "%. Les fonds ont été versés sur votre compte.";
            document.getElementById("pret-montant").value = "";
        } else {
            u.prets.push({
                id: nouvelId("pr"),
                montant: montant,
                taux: carte.tauxEmprunt,
                date: new Date().toISOString(),
                statut: "en attente de dossier"
            });
            majUtilisateur();
            message.textContent = "Montant supérieur au plafond sans dossier (" +
                carte.empruntMaxSansDossier.toLocaleString("fr-FR") + " €). Une demande de dossier a été enregistrée, elle est en cours d'examen dans votre salon de conseil ACB.";
            document.getElementById("pret-montant").value = "";
        }
        rendrePret();
        rendreAccueil();
    });
}

function rendrePret() {
    const carte = infoCarte();
    document.getElementById("pret-regles").textContent =
        "Votre " + carte.type + " permet un emprunt jusqu'à " +
        carte.empruntMaxSansDossier.toLocaleString("fr-FR") + " € sans dossier à " + carte.tauxEmprunt +
        "%. Au-delà, une demande de dossier est nécessaire.";

    const liste = document.getElementById("pret-liste");
    liste.innerHTML = "";
    if (u.prets.length === 0) {
        liste.innerHTML = '<p class="vide">Aucun prêt en cours.</p>';
        return;
    }
    u.prets.slice().reverse().forEach(pr => {
        const div = document.createElement("div");
        div.className = "pret-item";
        div.innerHTML = '<strong>' + formaterMontant(pr.montant, u.devise) + '</strong> à ' + pr.taux +
            '% · ' + new Date(pr.date).toLocaleDateString("fr-FR") +
            ' · <span class="badge ' + (pr.statut === "accorde" ? "badge-ok" : "badge-attente") + '">' + pr.statut + '</span>';
        liste.appendChild(div);
    });
}

/* ---------- Carte ---------- */

function initCarte() {
    document.getElementById("form-securite").addEventListener("submit", (e) => {
        e.preventDefault();
        const message = document.getElementById("securite-message");
        const identifiant = document.getElementById("sec-identifiant").value.trim();
        const motDePasse = document.getElementById("sec-motdepasse").value;
        if (identifiant === u.identifiant && motDePasse === u.motDePasse) {
            codeDebloque = true;
            message.textContent = "Code de confirmation déverrouillé. Cliquez sur chaque caractère pour l'afficher 3 secondes.";
            document.getElementById("form-securite").reset();
            rendreCodeConfirmation();
        } else {
            codeDebloque = false;
            message.textContent = "Identifiant ou mot de passe incorrect.";
        }
    });
    document.getElementById("btn-code-verrouiller").addEventListener("click", () => {
        codeDebloque = false;
        document.getElementById("securite-message").textContent = "Code de confirmation verrouillé.";
        rendreCodeConfirmation();
    });
}

function rendreCarte() {
    const carte = infoCarte();
    const visuelle = document.getElementById("carte-visuelle");
    visuelle.className = "carte-bancaire " + carte.classe;
    visuelle.style.background = "linear-gradient(135deg, " + carte.couleur + ", #1a1f2b)";
    document.getElementById("carte-type").textContent = carte.type;
    document.getElementById("carte-numero").textContent = u.code12.replace(/(\d{4})(?=\d)/g, "$1 ");
    document.getElementById("carte-titulaire").textContent = u.prenom.toUpperCase() + " " + u.nom.toUpperCase();
    document.getElementById("carte-cvv").textContent = u.code3;
    document.getElementById("carte-expiration").textContent = "∞";

    document.getElementById("carte-infos").innerHTML =
        "<li><strong>Frais immédiats :</strong> " + formaterMontant(carte.coutImmediat, u.devise) + "</li>" +
        "<li><strong>Abonnement :</strong> " + formaterMontant(carte.coutMensuel, u.devise) + " / mois</li>" +
        "<li><strong>Emprunt max sans dossier :</strong> " + formaterMontant(carte.empruntMaxSansDossier, u.devise) + " à " + carte.tauxEmprunt + "%</li>" +
        "<li><strong>Épargnes possibles :</strong> " + carte.nbEpargnes + "</li>" +
        "<li><strong>Assurance des achats :</strong> " + carte.assuranceAchats + "</li>" +
        "<li><strong>Plafond (30 jours) :</strong> " + formaterMontant(carte.plafond30j, u.devise) + "</li>";

    rendreCodeConfirmation();
}

function rendreCodeConfirmation() {
    const conteneur = document.getElementById("code-caracteres");
    conteneur.innerHTML = "";
    if (!codeDebloque) {
        const bouton = document.createElement("button");
        bouton.id = "btn-code-voir";
        bouton.className = "btn";
        bouton.textContent = "Voir mon code de confirmation";
        bouton.addEventListener("click", () => {
            document.getElementById("sec-identifiant").focus();
            document.getElementById("securite-message").textContent = "Renseignez votre identifiant et votre mot de passe pour accéder au code.";
        });
        conteneur.appendChild(bouton);
        return;
    }
    u.codeConfirmation.split("").forEach((caractere, index) => {
        const bouton = document.createElement("button");
        bouton.className = "caractere-code";
        bouton.textContent = "•";
        bouton.addEventListener("click", () => {
            if (bouton.dataset.affiche) return;
            bouton.dataset.affiche = "1";
            bouton.textContent = caractere;
            minuteriesCode.push(setTimeout(() => {
                bouton.textContent = "•";
                delete bouton.dataset.affiche;
            }, 3000));
        });
        conteneur.appendChild(bouton);
    });
}

/* ---------- Changer de carte ---------- */

function rendreChangement() {
    const conteneur = document.getElementById("cartes-liste");
    conteneur.innerHTML = "";
    CARTES_BANCAIRES.forEach(c => {
        const actuelle = c.type === u.carte;
        const div = document.createElement("div");
        div.className = "offre-carte" + (actuelle ? " actuelle" : "");
        div.style.borderColor = c.couleur;
        div.innerHTML =
            '<h3 style="color:' + c.couleur + '">' + c.type + (actuelle ? " <span class=\"badge\">Votre carte</span>" : "") + '</h3>' +
            '<ul>' +
            '<li>' + formaterMontant(c.coutImmediat, u.devise) + ' immédiats + ' + formaterMontant(c.coutMensuel, u.devise) + ' / mois</li>' +
            '<li>Emprunt max sans dossier : ' + formaterMontant(c.empruntMaxSansDossier, u.devise) + ' à ' + c.tauxEmprunt + '%</li>' +
            '<li>' + c.nbEpargnes + ' épargne(s)</li>' +
            '<li>Assurance achats : ' + c.assuranceAchats + '</li>' +
            '<li>Plafond 30 jours : ' + formaterMontant(c.plafond30j, u.devise) + '</li>' +
            '</ul>';
        if (!actuelle) {
            const bouton = document.createElement("button");
            bouton.className = "btn";
            bouton.textContent = "Choisir cette carte (" + formaterMontant(c.coutImmediat, u.devise) + ")";
            bouton.addEventListener("click", () => changerCarte(c));
            div.appendChild(bouton);
        }
        conteneur.appendChild(div);
    });
}

function changerCarte(carte) {
    const message = document.getElementById("changement-message");
    if (u.solde < carte.coutImmediat) {
        message.textContent = "Solde insuffisant : il vous faut " + formaterMontant(carte.coutImmediat, u.devise) +
            " immédiatement (solde actuel : " + formaterMontant(u.solde, u.devise) + ").";
        return;
    }
    u.solde -= carte.coutImmediat;
    u.carte = carte.type;
    while (u.epargnes.length > carte.nbEpargnes) {
        const ep = u.epargnes.pop();
        u.solde += ep.montant;
        ajouterOperation(u, "Retrait automatique de l'épargne (changement de carte)", ep.montant, "epargne");
    }
    ajouterOperation(u, "Changement de carte : " + carte.type, -carte.coutImmediat, "carte");
    majUtilisateur();
    message.textContent = "Bienvenue ! Votre " + carte.type + " est active.";
    rendreChangement();
    rendreAccueil();
}
