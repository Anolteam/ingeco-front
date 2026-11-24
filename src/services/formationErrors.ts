import { ApiClientError } from './apiClient';

export function formationErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    switch (error.status) {
      case 401: return 'Votre session a expiré ou vous n’êtes pas connecté. Veuillez vous reconnecter.';
      case 403: return 'Vous n’avez pas l’autorisation d’effectuer cette action.';
      case 404: return 'Cette formation ou cette demande n’existe plus. Actualisez la liste.';
      case 409: return 'Cette action est en conflit avec l’état actuel de la demande. Actualisez la liste.';
      case 422: return 'Les informations saisies sont invalides. Vérifiez les champs et leurs longueurs.';
      default: return `${error.message} (HTTP ${error.status})`;
    }
  }
  return error instanceof Error ? error.message : 'La requête a échoué.';
}
