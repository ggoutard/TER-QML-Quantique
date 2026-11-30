"""
Ce fichier contient tous les calculs liés à la série de Fourier quantique, depuis les éléments fondamentaux jusqu'à son calcul final.
"""

from scipy.integrate import quad
import numpy as np

from source.quantum_encoding import *

class quatum_fourrier_serie: 
    """Classe regroupant tous les éléments de calcul de la série de Fourier quantique."""
    
    @staticmethod
    def M(pauli):
        """
        Vérifie l'opérateur Pauli et le convertit en matrice d'observation.

        - **pauli** : Porte quantique sous forme de *np.array*.

        **Retourne** : La porte *np.array* Pauli modifiée sous forme de matrice d'observation.
        """
        valid = [quantum_encoding.Pauli.X, quantum_encoding.Pauli.Y, quantum_encoding.Pauli.Z]
        
        if any(np.array_equal(pauli, valid_pauli) for valid_pauli in valid):
            return pauli
        else:
            raise ValueError(f"Erreur : {pauli} n'est pas un Pauli valide")

    @staticmethod
    def c0(M, theta1, theta2):
        """
        Construit le coefficient C0 quantique basé sur une matrice d'observation et deux valeurs de theta.

        - **M** : Matrice d'observation.
        - **theta1** : Valeur *float* pour configurer la porte W.
        - **theta2** : Valeur *float* pour configurer la porte W.

        **Retourne** : Un float représentant un coefficient de Fourier.
        """
        c_0 = 0

        W_1, W_2 = quantum_encoding.get_door_W(theta1), quantum_encoding.get_door_W(theta2)
        W_conj_1, W_conj_2 = quantum_encoding.get_door_W_conjuguee(theta1), quantum_encoding.get_door_W_conjuguee(theta2)
        
        for i in range(M.shape[0]):
            for i_prime in range(M.shape[1]):
                term = M[i, i_prime] * W_conj_1[0, 1] * W_conj_2[1, i] * W_2[i, 0] * W_1[0, 0]
                c_0 += term
        
        return c_0
    
    @staticmethod
    def c2(M, theta1, theta2):
        """
        Construit le coefficient C2 quantique basé sur une matrice d'observation et deux valeurs de theta.

        - **M** : Matrice d'observation.
        - **theta1** : Valeur *float* pour configurer la porte W.
        - **theta2** : Valeur *float* pour configurer la porte W.

        **Retourne** : Un float représentant un coefficient de Fourier.
        """
        c_2 = 0
        
        W_1, W_2 = quantum_encoding.get_door_W(theta1), quantum_encoding.get_door_W(theta2)
        W_conj_1, W_conj_2 = quantum_encoding.get_door_W_conjuguee(theta1), quantum_encoding.get_door_W_conjuguee(theta2)
        
        for i in range(M.shape[0]):
            for i_prime in range(M.shape[1]):
                term = M[i, i_prime] * W_conj_1[0, 0] * W_conj_2[0, i] * W_2[i_prime, 1] * W_1[1, 0]
                c_2 += term
        
        return c_2
    
    @staticmethod
    def fourier(x, theta1, theta2, gamma=0.5):
        """
        Calcule la valeur de la série quantique pour une variable X donnée.

        - **x** : Variable pour l'encodage quantique.
        - **theta1** : Valeur *float* pour configurer la porte W.
        - **theta2** : Valeur *float* pour configurer la porte W.
        """
        M_matrix = quatum_fourrier_serie.M(quantum_encoding.Pauli.Z)
        x_rescale = quantum_encoding.x_tilde(gamma, x)

        c2_val = quatum_fourrier_serie.c2(M_matrix, theta1, theta1)
        c0_val = quatum_fourrier_serie.c0(M_matrix, theta2, theta2)

        return c0_val + 2 * np.abs(c2_val) * np.cos(2 * x_rescale - np.angle(c2_val + 1e-8))
