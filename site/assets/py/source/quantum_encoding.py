"""Ce fichier englobe toutes les implémentations de bas niveau pour l'encodage de données quantiques dans les qubits, incluant les portes et les fonctions importantes associées."""  

from source.quantum_doors import *

import numpy as np
from scipy.linalg import expm 

class quantum_encoding:
    """Classe qui représente tous les éléments liés à l'encodage quantique, ainsi que toutes les portes spécifiques qui en découlent pour une utilisation dans les notebooks."""

    class Pauli:
        """Classe qui regroupe toutes les portes Pauli en *np.array*."""  

        X = quantum_door.X
        """La porte quantique X."""  

        Y = quantum_door.Y
        """La porte quantique Y."""  

        Z = quantum_door.Z
        """La porte quantique Z."""  


    # Définition de la fonction Hamiltonian
   
    def Hamiltonian(pauli):
        """
        Fonction qui vérifie l'opérateur Pauli et qui le convertit en opérateur Hamiltonien.  

        - **pauli** : Porte quantique sous forme de *np.array*.  

        **Retourne** : Retourne la porte Pauli modifiée, mise en paramètre sous forme d'opérateur Hamiltonien.  
        """

        # Liste des valeurs valides
        valid = [quantum_encoding.Pauli.X, quantum_encoding.Pauli.Y, quantum_encoding.Pauli.Z]
        
        # Vérification et conversion en Hamiltonien
        if any(np.array_equal(pauli, valid_pauli) for valid_pauli in valid):
            return (1/2) * pauli
        else:
            raise ValueError(f"Erreur : {pauli} n'est pas un opérateur Pauli valide.")


   
    def G(qubit, x, pauli_operator=Pauli.X):
        """
        Fonction qui encode une valeur x dans un qubit selon l'opérateur Hamiltonien donné.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **x** : Une liste de valeurs x à encoder.  
        - **pauli_operator** : Porte quantique sous forme de *np.array*.  

        **Retourne** : Retourne le qubit modifié avec l'encodage des différentes valeurs de x.  
        """

    
        # On construit la porte Hamiltonienne
        
        H = quantum_encoding.Hamiltonian(pauli_operator)

        encoded_matrix = np.eye(2, dtype=complex)  # Matrice identité 2x2
        encoded_matrix = encoded_matrix @ exp(1j * x * H)
            
        return encoded_matrix @ qubit

   
    def R(qubit, phi, theta, omega): 
        """
        Fonction qui encode les valeurs phi, theta et omega dans un qubit.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **phi** : Valeur *float* pour configurer la porte.  
        - **theta** : Valeur *float* pour configurer la porte.
        - **omega** : Valeur *float* pour configurer la porte.

        **Retourne** : Retourne le qubit modifié avec les valeurs mises en paramètre.  
        """

        new_qubit  = quantum_door.RZ(qubit, omega)
        new_qubit  = quantum_door.RY(new_qubit, theta)
        return quantum_door.RZ(new_qubit, phi)


   
    def W(qubit, theta):
        """
        Fonction qui encode un triplet theta dans un qubit.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **theta** : Un vecteur *np.array* de taille 3 pour configurer la porte ROT.

        **Retourne** : Retourne le qubit modifié avec les valeurs mises en paramètre.  
        """
        return quantum_encoding.R(qubit, theta[0], theta[1], theta[2])


   
    def U(qubit, weights, X=None):
        """
        Fonction qui encode un qubit selon des poids de configuration et une valeur x.  

        - **qubit** : Vecteur *np.array* de taille 2.  
        - **weights** : Un tableau de triplets de taille 3 *np.array* de taille n pour configurer le qubit.

        **Retourne** : Retourne le qubit modifié avec les valeurs mises en paramètre.  
        """
        # On définit les portes W selon les paramètres arbitraires

        for theta in weights:
            
            for x in X :  
                qubit = quantum_encoding.W(qubit, theta)
                qubit = quantum_encoding.G(qubit, x)
            
        qubit = quantum_encoding.W(qubit, weights[-1])

        # On applique la fonction U

        return qubit

   
    def get_door_R(phi, theta, omega): 
        """
        Fonction qui génère une porte ROT en fonction des valeurs phi, theta et omega.  

        - **phi** : Valeur *float* pour configurer la porte.  
        - **theta** : Valeur *float* pour configurer la porte.
        - **omega** : Valeur *float* pour configurer la porte.

        **Retourne** : Retourne la porte ROT sous forme de *np.array* 2x2.  
        """
        return quantum_door.get_door_RZ(omega) @ quantum_door.get_door_RY(theta) @ quantum_door.get_door_RZ(phi) 

   
    def get_door_W(theta): 
        """
        Fonction qui génère une porte W en fonction d'un triplet theta.  
        
        - **theta** : Un vecteur *np.array* de taille 3 pour configurer la porte ROT.

        **Retourne** : Retourne la porte W sous forme de *np.array* 2x2.  
        """
        return quantum_encoding.get_door_R(theta[0], theta[1], theta[2])

   
    def W_conjuguee(qubit, theta):
        """
        Fonction qui applique une porte W conjuguée à un qubit.  

        - **theta** : Un vecteur *np.array* de taille 3 pour configurer la porte ROT.

        **Retourne** : Retourne le qubit modifié avec la porte W conjuguée.  
        """
        neg_theta = [-theta[2], -theta[1], -theta[0]]
        return quantum_encoding.W(qubit, neg_theta) 

   
    def get_door_W_conjuguee(theta):
        """
        Fonction qui génère une porte W conjuguée en fonction d'un triplet theta.  
        
        - **theta** : Un vecteur *np.array* de taille 3 pour configurer la porte ROT.

        **Retourne** : Retourne la porte W conjuguée sous forme de *np.array* 2x2.  
        """
        neg_theta = [-theta[2], -theta[1], -theta[0]]
        return quantum_encoding.get_door_W(neg_theta)

   
    def x_tilde(gamma, x):
        """
        Fonction qui rescale les données selon un facteur gamma donné.  
        
        - **gamma** : Facteur *float* pour re-scaler la valeur x.

        **Retourne** : Retourne la valeur x mise à l'échelle selon gamma.  
        """
        return gamma * x

    
    class torch_Pauli:
        """Classe qui regroupe toutes les portes Pauli en *torch.Tensor*."""

        X = quantum_door.torch_X
        """La porte quantique X sous forme de *torch.Tensor*."""

        Y = quantum_door.torch_Y
        """La porte quantique Y sous forme de *torch.Tensor*."""

        Z = quantum_door.torch_Z
        """La porte quantique Z sous forme de *torch.Tensor*."""


    # Définition de la fonction Hamiltonian
    def torch_Hamiltonian(pauli):
        """
        Fonction qui vérifie l'opérateur Pauli et qui le convertit en opérateur Hamiltonien.  

        - **pauli** : Porte quantique sous forme de *torch.Tensor*.  

        **Retourne** : Retourne la porte Pauli modifiée, mise en paramètre sous forme d'opérateur Hamiltonien.  
        """
        valid = [quantum_encoding.torch_Pauli.X, quantum_encoding.torch_Pauli.Y, quantum_encoding.torch_Pauli.Z]

        if any(torch.equal(pauli, valid_pauli) for valid_pauli in valid):
            return (1/2) * pauli
        else:
            raise ValueError(f"Erreur : {pauli} n'est pas un opérateur Pauli valide.")


    # Définition de la fonction G
    def torch_G(qubit, x, pauli_operator=torch_Pauli.X):
        """
        Fonction qui encode une valeur x dans un qubit selon l'opérateur Hamiltonien donné.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **x** : Une liste de valeurs x à encoder.  
        - **pauli_operator** : Porte quantique sous forme de *torch.Tensor*.  

        **Retourne** : Retourne le qubit modifié avec l'encodage des différentes valeurs de x.  
        """
        H = quantum_encoding.torch_Hamiltonian(pauli_operator)

        encoded_matrix = torch.eye(2, dtype=torch.complex64)  # Matrice identité 2x2
        encoded_matrix = encoded_matrix @ expm(1j * x * H)

        return encoded_matrix @ qubit

    # Définition de la fonction R
    def torch_R(qubit, phi, theta, omega): 
        """
        Fonction qui encode les valeurs phi, theta et omega dans un qubit.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **phi** : Valeur *float* pour configurer la porte.  
        - **theta** : Valeur *float* pour configurer la porte.
        - **omega** : Valeur *float* pour configurer la porte.

        **Retourne** : Retourne le qubit modifié avec les valeurs mises en paramètre.  
        """
        new_qubit = quantum_door.torch_RZ(qubit, omega)
        new_qubit = quantum_door.torch_RY(new_qubit, theta)
        return quantum_door.torch_RZ(new_qubit, phi)


    # Définition de la fonction W
    def torch_W(qubit, theta):
        """
        Fonction qui encode un triplet theta dans un qubit.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **theta** : Un vecteur *torch.Tensor* de taille 3 pour configurer la porte ROT.

        **Retourne** : Retourne le qubit modifié avec les valeurs mises en paramètre.  
        """
        return quantum_encoding.torch_R(qubit, theta[0], theta[1], theta[2])


    # Définition de la fonction U
    def torch_U(qubit, weights, X=None):
        """
        Fonction qui encode un qubit selon des poids de configuration et une valeur x.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **weights** : Un tableau de triplets de taille 3 *torch.Tensor* de taille n pour configurer le qubit.

        **Retourne** : Retourne le qubit modifié avec les valeurs mises en paramètre.  
        """
        for theta in weights:
            for x in X:
                qubit = quantum_encoding.torch_W(qubit, theta)
                qubit = quantum_encoding.torch_G(qubit, x)

        qubit = quantum_encoding.torch_W(qubit, weights[-1])

        return qubit
    
    # Définition de la fonction get_torch_R
    def get_torch_R(phi, theta, omega): 
        """
        Fonction qui génère une porte ROT en fonction des valeurs phi, theta et omega.  

        - **phi** : Valeur *float* pour configurer la porte.  
        - **theta** : Valeur *float* pour configurer la porte.
        - **omega** : Valeur *float* pour configurer la porte.

        **Retourne** : Retourne la porte ROT sous forme de *torch.Tensor* 2x2.  
        """
        return quantum_door.get_torch_RZ(omega) @ quantum_door.get_torch_RY(theta) @ quantum_door.get_torch_RZ(phi) 


    # Définition de la fonction get_torch_W
    def get_torch_W(theta): 
        """
        Fonction qui génère une porte W en fonction d'un triplet theta.  
            
        - **theta** : Un vecteur *torch.Tensor* de taille 3 pour configurer la porte ROT.

        **Retourne** : Retourne la porte W sous forme de *torch.Tensor* 2x2.  
        """
        return quantum_encoding.get_torch_R(theta[0], theta[1], theta[2])


    # Définition de la fonction torch_W_conjuguee
    def torch_W_conjuguee(qubit, theta):
        """
        Fonction qui applique une porte W conjuguée à un qubit.  

        - **qubit** : Vecteur *torch.Tensor* de taille 2.  
        - **theta** : Un vecteur *torch.Tensor* de taille 3 pour configurer la porte ROT.

        **Retourne** : Retourne le qubit modifié avec la porte W conjuguée.  
        """
        neg_theta = [-theta[2], -theta[1], -theta[0]]
        return quantum_encoding.torch_W(qubit, neg_theta) 


    # Définition de la fonction get_torch_W_conjuguee
    def get_torch_W_conjuguee(theta):
        """
        Fonction qui génère une porte W conjuguée en fonction d'un triplet theta.  
        
        - **theta** : Un vecteur *torch.Tensor* de taille 3 pour configurer la porte ROT.

        **Retourne** : Retourne la porte W conjuguée sous forme de *torch.Tensor* 2x2.  
        """
        neg_theta = [-theta[2], -theta[1], -theta[0]]
        return quantum_encoding.get_torch_W(neg_theta)
