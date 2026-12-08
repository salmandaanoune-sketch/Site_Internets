document.addEventListener("DOMContentLoaded", async () => {
    await chargerDB();

    const formConnexion = document.getElementById("form-connexion");
    if (formConnexion) {
        formConnexion.addEventListener("submit", (e) => {
            e.preventDefault();
            const identifiant = document.getElementById("connexion-identifiant").value.trim();
            const motDePasse = document.getElementById("connexion-motdepasse").value;
            const erreur = document.getElementById("connexion-erreur");
            const u = ACB_DB.utilisateurs.find(
                x => x.identifiant.toLowerCase() === identifiant.toLowerCase() && x.motDePasse === motDePasse
            );
            if (!u) {
                erreur.textContent = "Identifiant ou mot de passe incorrect.";
                erreur.hidden = false;
                return;
            }
            localStorage.setItem("acb_session", u.id);
            window.location.href = "compte.html";
        });
    }

    const formInscription = document.getElementById("form-inscription");
    if (formInscription) {
        formInscription.addEventListener("submit", (e) => {
            e.preventDefault();
            const erreur = document.getElementById("inscription-erreur");
            erreur.hidden = true;

            const identifiant = document.getElementById("ins-identifiant").value.trim();
            const motDePasse = document.getElementById("ins-motdepasse").value;
            const confirmation = document.getElementById("ins-motdepasse2").value;
            const email = document.getElementById("ins-email").value.trim();

            if (motDePasse.length < 6) {
                erreur.textContent = "Le mot de passe doit contenir au moins 6 caractères.";
                erreur.hidden = false;
                return;
            }
            if (motDePasse !== confirmation) {
                erreur.textContent = "Les deux mots de passe ne correspondent pas.";
                erreur.hidden = false;
                return;
            }
            if (ACB_DB.utilisateurs.some(u => u.identifiant.toLowerCase() === identifiant.toLowerCase())) {
                erreur.textContent = "Cet identifiant est déjà utilisé.";
                erreur.hidden = false;
                return;
            }

            const u = {
                id: nouvelId("u"),
                identifiant: identifiant,
                motDePasse: motDePasse,
                nom: document.getElementById("ins-nom").value.trim(),
                prenom: document.getElementById("ins-prenom").value.trim(),
                dateNaissance: document.getElementById("ins-naissance").value,
                code12: genererCode12(),
                code3: genererCode3(),
                codeConfirmation: genererCodeConfirmation(),
                email: email,
                pays: document.getElementById("ins-pays").value.trim(),
                continent: document.getElementById("ins-continent").value,
                devise: document.getElementById("ins-devise").value,
                solde: 0,
                carte: "Carte Classique",
                epargnes: [],
                prets: [],
                operations: [{
                    id: nouvelId("op"),
                    date: new Date().toISOString(),
                    libelle: "Ouverture de compte",
                    montant: 0,
                    categorie: "compte"
                }]
            };
            ACB_DB.utilisateurs.push(u);
            majUtilisateur();
            localStorage.setItem("acb_session", u.id);
            window.location.href = "compte.html";
        });
    }
});
