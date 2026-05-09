class SearchHistory extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._history = [];
  }

  // Permet à Angular (ou autre framework) de passer les données via Property Binding
  set history(value) {
    if (typeof value === 'string') {
      try {
        this._history = JSON.parse(value);
      } catch (e) {
        this._history = [];
      }
    } else {
      this._history = value || [];
    }
    this.render();
  }

  get history() {
    return this._history;
  }

  // Appelé quand le composant est inséré dans le DOM
  connectedCallback() {
    this.render();
  }

  render() {
    const style = `
      <style>
        :host {
          display: block;
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          color: #1a1a1a;
        }
        .empty-state {
          color: #868e96;
          text-align: center;
          padding: 3rem 1.5rem;
          background: #fcfcfc;
          border-radius: 12px;
          border: 1px dashed #dee2e6;
          font-size: 0.95rem;
        }
        h2 {
          font-size: 1.1rem;
          font-weight: 600;
          margin-bottom: 1.25rem;
          color: #495057;
        }
        .history-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .history-item {
          background-color: #ffffff;
          border: 1px solid #f1f3f5;
          border-radius: 12px;
          padding: 1.25rem;
          box-shadow: 0 2px 8px rgba(0,0,0,0.02);
        }
        h3 {
          margin-top: 0;
          margin-bottom: 1rem;
          font-size: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          border-bottom: 1px solid #f1f3f5;
          padding-bottom: 0.75rem;
        }
        .history-prompt {
          color: #212529;
          font-weight: 600;
        }
        small {
          font-size: 0.75rem;
          color: #adb5bd;
        }
        ul {
          margin: 0;
          padding-left: 0;
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }
        li {
          padding: 0.6rem 0.75rem;
          background-color: #f8f9fa;
          border-radius: 8px;
          font-size: 0.9rem;
          color: #495057;
          border: 1px solid transparent;
        }
        strong {
          color: #212529;
          font-weight: 600;
        }
      </style>
    `;

    if (this._history.length === 0) {
      this.shadowRoot.innerHTML = `${style}<div class="empty-state">Aucun historique disponible. Effectuez une première recherche !</div>`;
      return;
    }

    const listHtml = this._history.map(item => {
      // Formatage de la date en local string
      const dateStr = new Date(item.date).toLocaleString('fr-FR', {
        dateStyle: 'short',
        timeStyle: 'short'
      });

      const songsHtml = item.results.map(rec => `
        <li><strong>${rec.title}</strong> - ${rec.artist}</li>
      `).join('');

      return `
        <div class="history-item">
          <h3>
            <span class="history-prompt">"${item.prompt}"</span>
            <small>${dateStr}</small>
          </h3>
          <ul>
            ${songsHtml}
          </ul>
        </div>
      `;
    }).join('');

    this.shadowRoot.innerHTML = `${style}<h2>Historique des recherches (MFE)</h2><div class="history-list">${listHtml}</div>`;
  }
}

// Déclaration du custom element pour le navigateur
customElements.define('search-history', SearchHistory);
