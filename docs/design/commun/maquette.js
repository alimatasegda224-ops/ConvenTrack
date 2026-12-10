/*
 * Comportements communs aux trois maquettes statiques ConvenTrack (aucune donnée réelle).
 * Chaque direction a son propre HTML/CSS ; ce script ne repose que sur des attributs data-*.
 * Rien n'est enregistré : tout est simulé dans la page.
 */
(function () {
  'use strict'
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s))

  /* ---------- Annonce pour lecteurs d'écran ---------- */
  function annoncer(texte) {
    const zone = $('[data-annonce]')
    if (!zone) return
    zone.textContent = ''
    setTimeout(() => (zone.textContent = texte), 30)
  }

  /* ---------- Écrans (Échéances, Fiche, Mobile, Composants) ---------- */
  function afficher(ecran) {
    const ecrans = $$('[data-ecran]')
    if (!ecrans.some((e) => e.dataset.ecran === ecran)) ecran = ecrans[0]?.dataset.ecran
    ecrans.forEach((e) => (e.hidden = e.dataset.ecran !== ecran))
    $$('[data-goto]').forEach((a) => {
      if (a.dataset.goto === ecran) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    })
    document.body.dataset.ecranCourant = ecran
    const titre = $(`[data-ecran="${ecran}"] h1`)
    if (titre) document.title = `${titre.textContent.trim()} · ConvenTrack (maquette)`
  }
  document.addEventListener('click', (e) => {
    const lien = e.target.closest('[data-goto]')
    if (!lien) return
    e.preventDefault()
    history.replaceState(null, '', `#${lien.dataset.goto}`)
    afficher(lien.dataset.goto)
    window.scrollTo(0, 0)
  })
  afficher(location.hash.slice(1))

  /* ---------- Onglets (motif WAI-ARIA « tabs », flèches gauche/droite) ---------- */
  $$('[role="tablist"]').forEach((liste) => {
    const onglets = $$('[role="tab"]', liste)
    function choisir(o) {
      onglets.forEach((x) => {
        const actif = x === o
        x.setAttribute('aria-selected', String(actif))
        x.tabIndex = actif ? 0 : -1
        const p = document.getElementById(x.getAttribute('aria-controls'))
        if (p) p.hidden = !actif
      })
    }
    onglets.forEach((o, i) => {
      o.addEventListener('click', () => choisir(o))
      o.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
        const n = onglets[(i + (e.key === 'ArrowRight' ? 1 : -1) + onglets.length) % onglets.length]
        choisir(n)
        n.focus()
      })
    })
  })

  /* ---------- Ouvrir / fermer un panneau (renouvellement, détails) ---------- */
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-ouvrir]')
    if (o) {
      const cible = document.getElementById(o.dataset.ouvrir)
      if (!cible) return
      $$('[data-panneau]').forEach((p) => p !== cible && (p.hidden = true))
      cible.hidden = false
      const titre = o.dataset.titre
      if (titre) $$('[data-panneau-titre]', cible).forEach((t) => (t.textContent = titre))
      const focus = $('input, button, [tabindex]', cible)
      if (focus) focus.focus()
      return
    }
    const f = e.target.closest('[data-fermer]')
    if (f) {
      const cible = document.getElementById(f.dataset.fermer)
      if (cible) cible.hidden = true
    }
  })
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    $$('[data-panneau]').forEach((p) => (p.hidden = true))
  })

  /* ---------- Dépôt du PDF (simulé) ---------- */
  $$('[data-depot]').forEach((zone) => {
    const choisir = () => {
      zone.classList.add('depot-rempli')
      const nom = $('[data-depot-nom]', zone) || $('[data-depot-nom]', zone.parentElement)
      if (nom) nom.textContent = 'Convention_Institut_Gamma_2026.pdf · 412 Ko'
      $$('[data-preremplir]').forEach((b) => (b.disabled = false))
      annoncer('Fichier déposé : Convention_Institut_Gamma_2026.pdf')
    }
    zone.addEventListener('click', choisir)
    zone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        choisir()
      }
    })
  })

  /* ---------- Préremplissage par l'IA (simulé) ---------- */
  $$('[data-preremplir]').forEach((bouton) => {
    bouton.addEventListener('click', () => {
      const libelle = bouton.textContent
      bouton.disabled = true
      bouton.textContent = 'Lecture du PDF…'
      setTimeout(() => {
        $$('[data-ia-valeur]').forEach((champ) => {
          champ.value = champ.dataset.iaValeur
          const bloc = champ.closest('[data-champ]')
          if (bloc) bloc.classList.add('ia-propose')
          champ.dispatchEvent(new Event('ia', { bubbles: true }))
        })
        const combo = $('[data-combo]')
        if (combo && combo.dataset.iaPartenaire) {
          ajouterJeton(combo, combo.dataset.iaPartenaire)
          combo.closest('[data-champ]')?.classList.add('ia-propose')
        }
        calculerFin()
        $$('[data-ia-message]').forEach((m) => (m.hidden = false))
        bouton.textContent = libelle
        bouton.disabled = false
        annoncer("5 champs proposés par l'IA. Vérifiez-les avant d'enregistrer.")
        majProgression()
      }, 700)
    })
  })
  // Toute saisie retire la marque « proposé par l'IA » du champ.
  document.addEventListener('input', (e) => {
    const bloc = e.target.closest('[data-champ]')
    if (bloc) {
      bloc.classList.remove('ia-propose')
      effacerErreur(bloc)
    }
    calculerFin()
    majProgression()
  })

  /* ---------- Date de fin calculée (RG-02) ---------- */
  function calculerFin() {
    const effet = $('[data-effet]')
    const duree = $('[data-duree]')
    const sortie = $('[data-fin]')
    if (!effet || !duree || !sortie) return
    const n = Number(duree.value)
    if (!effet.value || !Number.isInteger(n) || n <= 0) {
      sortie.textContent = sortie.dataset.vide || '—'
      sortie.classList.remove('fin-calculee')
      return
    }
    const d = new Date(`${effet.value}T00:00`)
    d.setMonth(d.getMonth() + n)
    d.setDate(d.getDate() - 1)
    sortie.textContent = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    sortie.classList.add('fin-calculee')
  }

  /* ---------- Sélecteur multi-valeurs des partenaires (combobox + jetons) ---------- */
  function ajouterJeton(combo, nom) {
    const jetons = $('[data-combo-jetons]', combo)
    if ($$('[data-jeton]', jetons).some((j) => j.dataset.jeton === nom)) return
    const j = document.createElement('span')
    j.className = 'jeton'
    j.dataset.jeton = nom
    j.innerHTML = `<span>${nom}</span><button type="button" aria-label="Retirer ${nom}">×</button>`
    jetons.appendChild(j)
    combo.closest('[data-champ]') && effacerErreur(combo.closest('[data-champ]'))
    majOptions(combo)
    majProgression()
  }
  function majOptions(combo) {
    const saisie = $('[data-combo-saisie]', combo)
    const pris = $$('[data-jeton]', combo).map((j) => j.dataset.jeton)
    const q = saisie.value.trim().toLowerCase()
    let visibles = 0
    $$('[role="option"]', combo).forEach((o) => {
      const ok = !pris.includes(o.dataset.valeur) && o.dataset.valeur.toLowerCase().includes(q)
      o.hidden = !ok
      if (ok) visibles++
    })
    const vide = $('[data-combo-vide]', combo)
    if (vide) vide.hidden = visibles > 0
  }
  $$('[data-combo]').forEach((combo) => {
    const saisie = $('[data-combo-saisie]', combo)
    const liste = $('[data-combo-liste]', combo)
    let actif = -1
    const options = () => $$('[role="option"]:not([hidden])', combo)
    const ouvrir = (o) => {
      liste.hidden = !o
      saisie.setAttribute('aria-expanded', String(o))
      if (!o) {
        actif = -1
        saisie.removeAttribute('aria-activedescendant')
      }
    }
    const surligner = (i) => {
      const opts = options()
      opts.forEach((o) => o.classList.remove('option-active'))
      if (!opts.length) return
      actif = (i + opts.length) % opts.length
      opts[actif].classList.add('option-active')
      saisie.setAttribute('aria-activedescendant', opts[actif].id)
      opts[actif].scrollIntoView({ block: 'nearest' })
    }
    saisie.addEventListener('focus', () => {
      majOptions(combo)
      ouvrir(true)
    })
    saisie.addEventListener('input', () => {
      majOptions(combo)
      ouvrir(true)
      surligner(0)
    })
    saisie.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        ouvrir(true)
        surligner(actif + 1)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        surligner(actif - 1)
      } else if (e.key === 'Enter') {
        const o = options()[actif]
        if (o) {
          e.preventDefault()
          ajouterJeton(combo, o.dataset.valeur)
          saisie.value = ''
          majOptions(combo)
          surligner(0)
          annoncer(`${o.dataset.valeur} ajouté`)
        }
      } else if (e.key === 'Escape') {
        ouvrir(false)
      } else if (e.key === 'Backspace' && !saisie.value) {
        const dernier = $$('[data-jeton]', combo).pop()
        if (dernier) {
          dernier.remove()
          majOptions(combo)
          annoncer(`${dernier.dataset.jeton} retiré`)
        }
      }
    })
    liste.addEventListener('mousedown', (e) => {
      const o = e.target.closest('[role="option"]')
      if (!o) return
      e.preventDefault()
      ajouterJeton(combo, o.dataset.valeur)
      saisie.value = ''
      majOptions(combo)
    })
    combo.addEventListener('click', (e) => {
      const b = e.target.closest('.jeton button')
      if (!b) return
      const j = b.closest('[data-jeton]')
      j.remove()
      majOptions(combo)
      annoncer(`${j.dataset.jeton} retiré`)
      saisie.focus()
    })
    saisie.addEventListener('blur', () => setTimeout(() => ouvrir(false), 120))
  })

  /* ---------- Validation et résumé des erreurs (motif « error summary ») ---------- */
  function effacerErreur(bloc) {
    bloc.classList.remove('en-erreur')
    $$('[aria-invalid]', bloc).forEach((c) => c.removeAttribute('aria-invalid'))
    const m = $('[data-erreur-texte]', bloc)
    if (m) m.hidden = true
  }
  function champsManquants(form) {
    return $$('[data-champ][data-obligatoire]', form).filter((bloc) => {
      if (bloc.hasAttribute('data-combo-champ')) return !$$('[data-jeton]', bloc).length
      const c = $('input, select, textarea', bloc)
      return c && !c.value.trim()
    })
  }
  function majProgression() {
    $$('form[data-valider]').forEach((form) => {
      const total = $$('[data-champ][data-obligatoire]', form).length
      const restants = champsManquants(form).length
      $$('[data-progression]').forEach((p) => {
        p.textContent = `${total - restants} sur ${total}`
      })
      $$('[data-progression-barre]').forEach((b) => (b.style.width = `${((total - restants) / total) * 100}%`))
      $$('[data-etape]').forEach((li) => {
        const section = document.getElementById(li.dataset.etape)
        if (!section) return
        const requis = $$('[data-champ][data-obligatoire]', section).length
        const manque = champsManquants(section).length
        li.dataset.fait = String(requis > 0 && manque === 0)
        const t = $('[data-etape-etat]', li)
        if (t) t.textContent = requis === 0 ? 'facultatif' : manque === 0 ? 'complet' : `${manque} à remplir`
      })
    })
  }
  $$('form[data-valider]').forEach((form) => {
    majProgression()
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      const resume = $('[data-resume-erreurs]', form.closest('[data-ecran]') || document)
      const manquants = champsManquants(form)
      $$('[data-champ]', form).forEach(effacerErreur)
      if (!manquants.length) {
        if (resume) resume.hidden = true
        const ok = $('[data-succes]')
        if (ok) {
          ok.hidden = false
          ok.focus()
        }
        annoncer('Convention enregistrée en brouillon (simulation).')
        return
      }
      const liste = $('ul', resume)
      liste.innerHTML = ''
      manquants.forEach((bloc) => {
        bloc.classList.add('en-erreur')
        const champ = $('input, select, textarea', bloc)
        if (champ) champ.setAttribute('aria-invalid', 'true')
        const m = $('[data-erreur-texte]', bloc)
        if (m) m.hidden = false
        const li = document.createElement('li')
        li.innerHTML = `<a href="#${champ.id}">${bloc.dataset.erreur}</a>`
        liste.appendChild(li)
      })
      resume.hidden = false
      resume.focus()
    })
  })
  // Un lien du résumé place le focus dans le champ concerné.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-resume-erreurs] a')
    if (!a) return
    e.preventDefault()
    const c = document.getElementById(a.getAttribute('href').slice(1))
    if (c) {
      c.scrollIntoView({ block: 'center' })
      c.focus()
    }
  })

  /* ---------- Mobile : navigation interne et « Marquer réalisé » ---------- */
  function afficherMobile(nom) {
    $$('[data-m-ecran]').forEach((e) => (e.hidden = e.dataset.mEcran !== nom))
    const cadre = $('[data-m-cadre]')
    if (cadre) cadre.scrollTop = 0
    const h = $(`[data-m-ecran="${nom}"] h1, [data-m-ecran="${nom}"] h2`)
    if (h) {
      h.tabIndex = -1
      h.focus()
    }
  }
  document.addEventListener('click', (e) => {
    const l = e.target.closest('[data-m-goto]')
    if (!l) return
    e.preventDefault()
    afficherMobile(l.dataset.mGoto)
  })
  if ($('[data-m-ecran]')) {
    $$('[data-m-ecran]').forEach((e, i) => (e.hidden = i !== 0))
  }
  function majRetards() {
    const n = $$('[data-engagement][data-statut="retard"]').length
    $$('[data-compteur-retard]').forEach((c) => {
      c.textContent = n === 0 ? 'Aucun engagement en retard' : n === 1 ? '1 engagement en retard' : `${n} engagements en retard`
    })
    $$('[data-si-retard]').forEach((b) => (b.hidden = n === 0))
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-realiser]')
    if (!b) return
    const carte = b.closest('[data-engagement]')
    carte.dataset.statut = 'realise'
    const t = $('[data-statut-texte]', carte)
    if (t) t.textContent = 'Réalisé le 5 déc. 2026'
    const ic = $('[data-statut-icone]', carte)
    if (ic) ic.innerHTML = '<use href="#i-fait"/>'
    // data-realiser="classe" : le bouton est remplacé par une coche statique de cette classe.
    if (b.dataset.realiser) {
      const s = document.createElement('span')
      s.className = b.dataset.realiser
      s.setAttribute('aria-hidden', 'true')
      s.innerHTML = '<svg class="ic"><use href="#i-fait"/></svg>'
      b.replaceWith(s)
    } else b.remove()
    majRetards()
    annoncer('Engagement marqué réalisé.')
  })
  $$('form[data-ajout-engagement]').forEach((f) =>
    f.addEventListener('submit', (e) => {
      e.preventDefault()
      const desc = $('#m-description', f)
      const ech = $('#m-echeance', f)
      const err = $('[data-m-erreur]', f)
      if (!desc.value.trim() || !ech.value) {
        err.hidden = false
        ;(!desc.value.trim() ? desc : ech).focus()
        return
      }
      err.hidden = true
      annoncer('Engagement ajouté (simulation).')
      afficherMobile('detail')
    }),
  )
})()
