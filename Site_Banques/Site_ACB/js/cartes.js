const CARTES_BANCAIRES = [
    {
        type: "Carte Classique",
        classe: "carte-classique",
        coutImmediat: 0,
        coutMensuel: 0,
        empruntMaxSansDossier: 12000,
        tauxEmprunt: 3,
        nbEpargnes: 1,
        assuranceAchats: "Non",
        plafond30j: 25000
    },
    {
        type: "Carte Bronze",
        classe: "carte-bronze",
        coutImmediat: 150,
        coutMensuel: 5,
        empruntMaxSansDossier: 15000,
        tauxEmprunt: 3,
        nbEpargnes: 1,
        assuranceAchats: "Non",
        plafond30j: 50000
    },
    {
        type: "Carte Argent",
        classe: "carte-argent",
        coutImmediat: 500,
        coutMensuel: 10,
        empruntMaxSansDossier: 25000,
        tauxEmprunt: 2.9,
        nbEpargnes: 1,
        assuranceAchats: "Non",
        plafond30j: 100000
    },
    {
        type: "Carte Or",
        classe: "carte-or",
        coutImmediat: 2500,
        coutMensuel: 25,
        empruntMaxSansDossier: 250000,
        tauxEmprunt: 2.8,
        nbEpargnes: 1,
        assuranceAchats: "Oui à hauteur de 50%",
        plafond30j: 1000000
    },
    {
        type: "Carte Diamant",
        classe: "carte-diamant",
        coutImmediat: 12000,
        coutMensuel: 150,
        empruntMaxSansDossier: 1000000,
        tauxEmprunt: 2.7,
        nbEpargnes: 2,
        assuranceAchats: "Oui à hauteur de 100%",
        plafond30j: 10000000
    },
    {
        type: "Carte de Skarn",
        classe: "carte-skarn",
        coutImmediat: 50000,
        coutMensuel: 500,
        empruntMaxSansDossier: 25000000,
        tauxEmprunt: 2.5,
        nbEpargnes: 5,
        assuranceAchats: "Oui, à hauteur de 120%",
        plafond30j: 500000000
    }
];

function carteParType(type) {
    return CARTES_BANCAIRES.find(c => c.type === type) || CARTES_BANCAIRES[0];
}

function deviseParCode(code) {
    return DEVISES.find(d => d.code === code) || DEVISES[0];
}

function formaterMontant(montantEur, codeDevise) {
    const d = deviseParCode(codeDevise);
    const valeur = montantEur * d.taux;
    const nbDecimales = d.taux >= 1000 ? 0 : 2;
    return valeur.toLocaleString("fr-FR", {
        minimumFractionDigits: nbDecimales,
        maximumFractionDigits: nbDecimales
    }) + " " + d.symbole;
}
