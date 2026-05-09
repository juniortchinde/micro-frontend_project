import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError } from 'rxjs';

export interface MusicRecommendation {
  title: string;
  artist: string;
}

export interface SearchHistory {
  prompt: string;
  results: MusicRecommendation[];
  date: Date;
}

@Injectable({
  providedIn: 'root'
})
export class LlmService {
  private http = inject(HttpClient);
  private apiUrl = 'http://127.0.0.1:11434/api/generate';

  getRecommendations(prompt: string): Observable<MusicRecommendation[]> {
    const formattedPrompt = `You are a music recommendation expert. Based on the user's request: "${prompt}", recommend 5 songs. You must respond ONLY with the results, one song per line. Each line MUST be formatted exactly as: Title|||Artist. Do not include any introduction, conclusion, numbering, bullet points, or empty lines.`;

    return this.http.post<any>(this.apiUrl, {
      model: 'llama3.1',
      prompt: formattedPrompt,
      stream: false
    }).pipe(
      map(response => this.parseResponse(response.response)),
      catchError(error => {
        console.error('Erreur lors de la récupération des recommandations', error);
        throw error;
      })
    );
  }

  private parseResponse(response: string): MusicRecommendation[] {
    const lines = response.split('\n').filter(line => line.trim().length > 0);
    const recommendations: MusicRecommendation[] = [];

    for (const line of lines) {
      // Pour éviter les bugs si "|||" n'est pas utilisé, ou utilisé avec des espaces
      const parts = line.split('|||');
      if (parts.length >= 2) {
        const title = parts[0].trim();
        // Si jamais l'artiste contient lui aussi "|||"
        const artist = parts.slice(1).join('|||').trim();

        // Supprimer les possibles numérotations indésirables ajoutées par l'IA (ex: "1. Titre")
        const cleanTitle = title.replace(/^\d+[\.\-]?\s*/, '');

        if (cleanTitle && artist) {
          recommendations.push({ title: cleanTitle, artist });
        }
      }
    }

    return recommendations.slice(0, 5);
  }
}
