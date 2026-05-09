import { Component, inject, signal, effect, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { LlmService, MusicRecommendation, SearchHistory } from './services/llm.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class App {
  private llmService = inject(LlmService);

  prompt = signal<string>('');
  recommendations = signal<MusicRecommendation[]>([]);
  history = signal<SearchHistory[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string>('');
  activeTab = signal<'search' | 'history'>('search');

  private searchSubject = new Subject<string>();

  constructor() {
    // Implémentation du debounce pour éviter de lancer trop de requêtes 
    // si on voulait utiliser une recherche automatique
    this.searchSubject.pipe(
      debounceTime(500),
      distinctUntilChanged()
    ).subscribe(searchTerm => {
      if (searchTerm.trim()) {
        this.executeSearch(searchTerm);
      }
    });

    // Chargement de l'historique depuis le localStorage
    const savedHistory = localStorage.getItem('music_history');
    if (savedHistory) {
      try {
        this.history.set(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Erreur lors de la lecture de l\'historique', e);
      }
    }

    // Sauvegarde automatique de l'historique lors d'une mise à jour
    effect(() => {
      localStorage.setItem('music_history', JSON.stringify(this.history()));
    });
  }

  // Si on tape, on peut soit laisser l'utilisateur cliquer sur "Rechercher", 
  // soit envoyer dans le Subject (bonus debounce). 
  // Ici on alimente le signal, la recherche manuelle est préférée pour LLM 
  // pour éviter des requêtes intermédiaires coûteuses, mais on l'a mis en place pour le bonus.
  onSearchInput(value: string) {
    this.prompt.set(value);
    // Décommenter pour auto-search après 500ms :
    // this.searchSubject.next(value);
  }

  search() {
    if (!this.prompt().trim() || this.isLoading()) return;
    this.executeSearch(this.prompt());
  }

  private executeSearch(query: string) {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.recommendations.set([]);

    this.llmService.getRecommendations(query).subscribe({
      next: (results) => {
        this.recommendations.set(results);
        this.isLoading.set(false);
        this.addToHistory(query, results);
      },
      error: (err) => {
        this.errorMessage.set('Erreur de communication avec Ollama. Vérifiez qu\'il tourne localement (http://localhost:11434).');
        this.isLoading.set(false);
      }
    });
  }

  private addToHistory(prompt: string, results: MusicRecommendation[]) {
    if (results.length === 0) return;
    
    this.history.update(h => [
      { prompt, results, date: new Date() },
      ...h
    ]);
  }

  searchYoutube(rec: MusicRecommendation) {
    const query = encodeURIComponent(`${rec.title} ${rec.artist}`);
    window.open(`https://www.youtube.com/results?search_query=${query}`, '_blank');
  }

  searchYoutubeMusic(rec: MusicRecommendation) {
    const query = encodeURIComponent(`${rec.title} ${rec.artist}`);
    window.open(`https://music.youtube.com/search?q=${query}`, '_blank');
  }

  setTab(tab: 'search' | 'history') {
    this.activeTab.set(tab);
  }
}
