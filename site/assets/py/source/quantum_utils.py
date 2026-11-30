"""
Ce fichier représente toutes les fonctions essentielles pour calculer et extraire les informations fondamentales d'un qubit.
"""
import cmath
import math
import numpy as np
import torch

class quantum : 
    """Classe qui regroupe toutes les fonctions essentielles pour les valeurs fondamentales d'un qubit."""

    # Définition de la fonction pour le calcul de theta
    def theta(qubit):
        """
        Fonction qui calcule l'amplitude theta d'un qubit.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Un *float* représentant un radian du qubit passé en paramètre.  
        """
        rad = 2 * cmath.acos(qubit[0]).real
        return rad

    def theta_degre(qubit):
        """
        Fonction qui calcule l'amplitude theta d'un qubit.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Un *float* représentant un degré du qubit passé en paramètre.  
        """
        return math.degrees(quantum.theta(qubit))

    # Définition de la fonction pour le calcul de phi
    def phi(qubit):
        """
        Fonction qui calcule l'amplitude phi d'un qubit.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Un *float* représentant un radian du qubit passé en paramètre.  
        """
        rad = np.angle(qubit[1])
        return rad

    def phi_degre(qubit):
        """
        Fonction qui calcule l'amplitude phi d'un qubit.  

        - **qubit** : Vecteur *np.array* de taille 2.  

        **Retourne** : Un *float* représentant un degré du qubit passé en paramètre.  
        """
        return math.degrees(quantum.phi(qubit))

    # Définition de la fonction de probabilité d'avoir 0 (P(0)) sur un qubit
    def P0(qubit, entier=True):
        """
        Fonction qui calcule la probabilité d'obtenir 0 lors de la mesure d'un qubit.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **entier** : variable *Boolean* permettant d'afficher la sortie en entier (entre 0 et 100).  

        **Retourne** : Un *float* représentant le pourcentage de chance d'obtenir 0 pour le qubit en paramètre.  
        """
        return abs(qubit[0])**2 * (100 if entier else 1)

    # Définition de la fonction de probabilité d'avoir 1 (P(1)) sur un qubit
    def P1(qubit, entier=True):
        """
        Fonction qui calcule la probabilité d'obtenir 1 lors de la mesure d'un qubit.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **entier** : variable *Boolean* permettant d'afficher la sortie en entier (entre 0 et 100).  

        **Retourne** : Un *float* représentant le pourcentage de chance d'obtenir 1 pour le qubit en paramètre.  
        """
        return abs(qubit[1])**2 * (100 if entier else 1)

    def show(qubit):
        """
        Fonction d'affichage des valeurs essentielles d'un qubit passé en paramètre.  
        """
        print(qubit)
        print(f"phi({quantum.phi_degre(qubit)}), theta({quantum.theta_degre(qubit)})")
        print(f"Probabilité d'avoir 0 : {quantum.P0(qubit)} %")
        print(f"Probabilité d'avoir 1 : {quantum.P1(qubit)} %")

    # Définition de la fonction pour le calcul de theta
    def torch_theta(qubit):
        """
        Fonction qui calcule l'amplitude theta d'un qubit avec Torch.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Un *float* représentant un radian du qubit passé en paramètre.  
        """
        rad = 2 * torch.acos(qubit[0]).real
        return rad

    def torch_theta_degre(qubit):
        """
        Fonction qui calcule l'amplitude theta d'un qubit en degrés avec Torch.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Un *float* représentant un degré du qubit passé en paramètre.  
        """
        return torch.rad2deg(quantum.torch_theta(qubit))

    # Définition de la fonction pour le calcul de phi
    def torch_phi(qubit):
        """
        Fonction qui calcule l'amplitude phi d'un qubit avec Torch.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Un *float* représentant un radian du qubit passé en paramètre.  
        """
        rad = torch.angle(qubit[1])
        return rad

    def torch_phi_degre(qubit):
        """
        Fonction qui calcule l'amplitude phi d'un qubit en degrés avec Torch.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  

        **Retourne** : Un *float* représentant un degré du qubit passé en paramètre.  
        """
        return torch.rad2deg(quantum.torch_phi(qubit))

    # Définition de la fonction de probabilité d'avoir 0 (P(0)) sur un qubit
    def torch_P0(qubit, entier=True):
        """
        Fonction qui calcule la probabilité d'obtenir 0 lors de la mesure d'un qubit avec Torch.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **entier** : variable *Boolean* permettant d'afficher la sortie en entier (entre 0 et 100).  

        **Retourne** : Un *float* représentant le pourcentage de chance d'obtenir 0 pour le qubit en paramètre.  
        """
        prob = torch.abs(qubit[0]) ** 2
        return prob * 100 if entier else prob

    # Définition de la fonction de probabilité d'avoir 1 (P(1)) sur un qubit
    def torch_P1(qubit, entier=True):
        """
        Fonction qui calcule la probabilité d'obtenir 1 lors de la mesure d'un qubit avec Torch.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **entier** : variable *Boolean* permettant d'afficher la sortie en entier (entre 0 et 100).  

        **Retourne** : Un *float* représentant le pourcentage de chance d'obtenir 1 pour le qubit en paramètre.  
        """
        prob = torch.abs(qubit[1]) ** 2
        return prob * 100 if entier else prob
