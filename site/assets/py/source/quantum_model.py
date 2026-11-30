"""
Ce fichier contient l’ensemble des classes essentielles à la mise en place d’un modèle d’intelligence artificielle permettant d’interagir avec la simulation quantique.
"""

import matplotlib.pyplot as plt
import numpy as np
import re
from source.quantum_circuit import quantum_circuit
from source.quantum_doors import quantum_door
from source.function import *
import time

class AdamOptimizer:
    """Classe qui représente l'optimiseur quantique permettant le réajustement des poids quantiques."""


    def __init__(self, learning_rate=0.01, beta1=0.9, beta2=0.999, epsilon=1e-8, delta=1e-5):
        """
        Ce constructeur initialise l'adaptateur en lui assignant tous les hyperparamètres clés pour la calibration du modèle.
            - **learning_rate** : Taux d'apprentissage du modèle.  
            - **beta1** : Coefficient du premier moment, représenté par un *float*.  
            - **beta2** : Coefficient du second moment, également un *float*.  
            - **epsilon** : Valeur infinitésimale en *float* utilisée pour éviter la division par zéro.  
            - **delta** : Paramètre en *float* permettant l'adaptation locale du modèle et l'ajustement des poids en conséquence.  
        """
        # Corps rétabli pour le site : il manque dans le code publié par la documentation pdoc.
        self.learning_rate = learning_rate
        self.beta1 = beta1
        self.beta2 = beta2
        self.epsilon = epsilon
        self.delta = delta
        self.m = None
        self.v = None
        self.t = 0

    def compute_gradient(self, f, w):
        """
        Méthode permettant de calculer les gradients en fonction de la fonction cible et des poids fournis en paramètre.        
        - **f** :  fonction qui que l'on applique dans le systeme pour calcule de gradient
        - **w** :  liste de poids en *float* que l'on traitre danb cette methode
        
        **Retourne** : Les gradients ainsi calculés.         
        """
        grad = np.zeros_like(w)
        for idx in np.ndindex(w.shape):
            w_plus = np.copy(w)
            w_minus = np.copy(w)
            w_plus[idx] += self.delta
            w_minus[idx] -= self.delta
            grad[idx] = (f(w_plus) - f(w_minus)) / (2 * self.delta)
        return grad

    def step(self, f, w):
        """
        Méthode qui va calibrer les poids w selon une fonction cible f
        - **f** :  fonction qui que l'on applique dans le systeme pour la qualibration des poids
        - **w** :  liste de poids en *float* que l'on traitre danb cette methode
        """
        if self.m is None:
            self.m = np.zeros_like(w)
        if self.v is None:
            self.v = np.zeros_like(w)
        self.t += 1
        grad = self.compute_gradient(f, w)
        self.m = self.beta1 * self.m + (1 - self.beta1) * grad
        self.v = self.beta2 * self.v + (1 - self.beta2) * (grad ** 2)
        m_hat = self.m / (1 - self.beta1 ** self.t)
        v_hat = self.v / (1 - self.beta2 ** self.t)
        w_new = w - self.learning_rate * m_hat / (np.sqrt(v_hat) + self.epsilon)
        return w_new


class quantum_model:
    """Classe qui représente un modèle quantique général permettant d’interagir avec les qubits."""
    def __init__(self, circuit, gamma, with_predictor = False):
        """
        Ce constructeur initialise le modèle quantique en lui assignant tous les hyperparamètres clés pour la calibration du modèle.
        - **circuit** : chaine de caractère représentant le circuit quantique utilisé dans le modèle.  
        - **gamma** : Facteur d'ajustement de type *float* influençant l'évolution du modèle.  
        - **with_predictor** : *Boolean* indiquant si un prédicteur doit être intégré au modèle (par défaut : False).  
        """
        self.circuit = circuit
        self.with_predictor = with_predictor
        # Comptage dynamique du nombre de couches représenté par la forme "v,v,v"
        self.num_layers = len(re.findall(r"v(?:\s*,\s*v){2}", circuit))
        
        self.gamma = gamma
        self.weights = 0.1 * np.random.randn(self.num_layers,3)
        quantum_circuit(circuit.replace('x', 'v')).draw()
        

    # interface d'utilisation du simulateur
    def _simulate_circuit(self, x, weights):
        """
        Méthode qui, à partir d'un **x** et de poids donnés, transmet les valeurs au simulateur quantique et en récupère la sortie.
        - **x** : Valeur de type *float* représentant la caractéristique de la fonction à encoder.
        - **weights** : Liste de *float* correspondant aux poids du modèle, encodés dans le circuit pour construire une solution visant à approximer une fonction.
        
        **retourne** : La valeur approximative du système pour le **x** donné.
        """
        # on récupère les positions pour envoyer les valeurs dynamiquement dans le circuit
        tokens = re.findall(r"v|x", self.circuit)
        
        # on convertit le circuit pour qu'il soit utilisable par le simulateur
        circuit_str = self.circuit.replace('x', 'v')
        
        # On initialise le simulateur
        simulator = quantum_circuit(circuit_str)

        # On convertit tous les poids sous forme de liste pour les aligner dans le circuit quantique
        flat_weights = weights.flatten()

        # liste des valeurs de remplacement avec l'index d'avancement
        replacement_values = []
        weight_index = 0

        # position par position, on positionne les valeurs selon les choix exposés dans le circuit
        for token in tokens:
            if token == 'x':
                replacement_values.append(float(self.gamma * x))
            else:
                replacement_values.append(float(flat_weights[weight_index]))
                weight_index += 1
        
        # On les introduit dans le circuit
        simulator.replace_values(replacement_values)
        
        if self.with_predictor: 
            # On récupère le qubit de mesure (toujours le premier initialement dans l'état fondamental) après son passage dans le circuit
            qubits = [simulator.apply_circuit()[0]]  # Renvoie la liste des états de chacun des qubits
        else :
            qubits = simulator.apply_circuit() 

        pauliZ = np.array([[1,  0],
                   [0, -1]], dtype=complex)

        def expval_z(psi):
            psi = psi / np.linalg.norm(psi)
            return np.vdot(psi, pauliZ @ psi).real
        mesure = np.sum([(expval_z(q)) for q in qubits])

        return mesure


    # fonction de forward dans le ciruit 
    def forward(self, x):
        """
        Méthode de forward du modèle quantique qui prend un **x** et renvoie la sortie du modèle.

        - **x** : Valeur de type *float* représentant la caractéristique de la fonction à encoder.
        
        **retourne** : La valeur approximative du modèle quantique pour le **x** donné.
        """
        outputs = []
        # On place tous les x dans le circuit, les uns après les autres, pour l'entraînement        
        for x_i in x:
            outputs.append(self._simulate_circuit(x_i, self.weights))
        return np.array(outputs)

    def square_loss(self, targets, predictions):
        """
        Méthode de calcul du coût-carré qui, à partir d'une liste d'éléments cibles et d'une liste de prédictions, calcule le coût au carré.

        - **targets** : Liste de type *float* contenant tous les éléments que l'on souhaite obtenir.
        - **predictions** : Liste de type *float* contenant tous les éléments approximés.
        
        **retourne** : Retourne une valeur de type *float* correspondant à la erreur quadratique entre ces deux listes.
        """

        loss = np.mean((targets - predictions)**2)
        return 0.5 * loss

    def compute_loss(self, x_batch, y_batch, weights=None):
        """
        Méthode de calcul de la perte quadratique du modèle quantique, qui compare les prédictions à une liste de valeurs cibles.

        - **x_batch** : Liste de valeurs *float* représentant les caractéristiques à encoder dans le modèle.
        - **y_batch** : Liste de valeurs *float* correspondant aux résultats attendus.
        - **weights** (optionnel) : Liste de *float* représentant les poids du modèle. Si aucun poids n'est fourni, ceux du modèle seront utilisés par défaut.
        
        **retourne** : Retourne une valeur *float* représentant la perte quadratique entre les prédictions du modèle et les valeurs cibles.
        """

        
        if weights is None:
            weights = self.weights

        preds = []

        for x_i in x_batch:
            preds.append(self._simulate_circuit(x_i, weights))

        # On retourne la perte quadratique
        return self.square_loss(y_batch, preds)

    def load_weights(self, weights):
        """
        Méthode qui charge les poids fournis en paramètre dans le modèle quantique.

        - **weights** : Liste de valeurs *float* représentant les poids du modèle, qui seront intégrés dans le calcul.
        """
        self.weights = weights.copy()

    def train_function(self, target_function, linespace=(-6,6), number_points=100,
                       
        steps=1000, learning_rate=0.3, batch_size=25, plot=True):

        """
        Méthode d'entraînement du modèle quantique sur une fonction cible, permettant d'ajuster les poids via optimisation.

        - **target_function** : Fonction cible à approximer.
        - **linespace** : Intervalle défini pour l'échantillonnage des entrées.
        - **number_points** : Nombre de points utilisés pour la discrétisation de la fonction cible.
        - **steps** : Nombre d'itérations de l'optimisation.
        - **learning_rate** : Taux d'apprentissage de l'optimiseur.
        - **batch_size** : Taille des mini-batches pour l'entraînement.
        - **plot** : Indique si l'évolution de l'entraînement doit être affichée graphiquement.
        
        **retourne** : Historique de la perte et les poids appris du modèle.
        """

        
        x = np.linspace(linespace[0], linespace[1], number_points, dtype=np.float32)
        y = np.array([target_function(x_) for x_ in x], dtype=np.float32)

        return self.train(x,y,steps,learning_rate,batch_size,plot)


    def train(self,x,y,steps=1000, learning_rate=0.3, batch_size=25, plot=True):
        
        """
        Méthode d'entraînement du modèle quantique via l'optimisation des poids.

        - **x** : Liste de valeurs *float* représentant les caractéristiques à encoder dans le modèle.
        - **y** : Liste de valeurs *float* correspondant aux résultats attendus.
        - **steps** : Nombre d'itérations d'entraînement pour l'optimisation.
        - **learning_rate** : Taux d'apprentissage utilisé par l'optimiseur Adam.
        - **batch_size** : Nombre d'éléments pris aléatoirement dans chaque mini-batch pour l'entraînement.
        - **plot** : Indique si l'évolution de l'entraînement doit être affichée graphiquement.
        
        **retourne** : Historique de la perte et les poids optimisés du modèle.
        """
       
        optimizer = AdamOptimizer(learning_rate=learning_rate)
        cost_history = []

        # — Configuration du plotting interactif si demandé —
        if plot:
            plt.ion()
            fig, (ax_loss, ax_pred) = plt.subplots(1, 2, figsize=(12, 5))
            line_loss, = ax_loss.plot([], [], label="Loss", linewidth=2)
            ax_loss.set_title("Évolution de la Loss (Adam)")
            ax_loss.set_xlabel("Itération")
            ax_loss.set_ylabel("Loss")
            ax_loss.legend()

            ax_pred.plot(x, y, label="Fonction cible", linewidth=2, color="#1f77b4")            
            pred_line, = ax_pred.plot(x, self.forward(x), '--', label="Prédiction", linewidth=2)
            ax_pred.set_title("Approximation de la fonction")
            ax_pred.set_xlabel("x")
            ax_pred.set_ylabel("Valeur")
            ax_pred.legend()
            plt.tight_layout()
            plt.show()

        # — Boucle d’optimisation —
        for step in range(steps):
            # mini-batch
            idx = np.random.choice(len(x), batch_size, replace=False)
            x_batch, y_batch = x[idx], y[idx]

            # closure de la loss pour l’optimiseur
            def loss_closure(w):
                return self.compute_loss(x_batch, y_batch, weights=w)

            # mise à jour des poids
            self.weights = optimizer.step(loss_closure, self.weights)
            loss_value = self.compute_loss(x_batch, y_batch)
            cost_history.append(loss_value)

            # mise à jour du graphique interactif
            if plot:
                line_loss.set_data(range(len(cost_history)), cost_history)
                ax_loss.relim(); ax_loss.autoscale_view()

                new_preds = self.forward(x)
                pred_line.set_ydata(new_preds)
                all_vals = np.concatenate((y, new_preds))
                y_min, y_max = all_vals.min(), all_vals.max()
                marge = 0.1 * (y_max - y_min)
                ax_pred.set_ylim(y_min - marge, y_max + marge)

                fig.canvas.draw()
                fig.canvas.flush_events()
                time.sleep(0.01)

            print(f"Step {step + 1}: Loss = {loss_value:.6f}")

        # — Affichage final —
        if plot:
            plt.ioff()
            plt.show()
        else:
            # tracé statique final
            preds_final = self.forward(x)
            fig, (ax_loss, ax_pred) = plt.subplots(1, 2, figsize=(12,5))

            # historique de la loss
            ax_loss.plot(range(len(cost_history)), cost_history, label="Loss", color="C0", linewidth=2)
            ax_loss.set_title("Historique de la Loss")
            ax_loss.set_xlabel("Itération")
            ax_loss.set_ylabel("Loss")
            ax_loss.legend()

            # approximation vs cible
            ax_pred.plot(x, y, label="Fonction cible", linewidth=2, color="#1f77b4")
            ax_pred.plot(x, preds_final, '--', label="Prédiction finale", color="C1", linewidth=2)
            ax_pred.set_title("Approximation de la fonction")
            ax_pred.set_xlabel("x")
            ax_pred.set_ylabel("Valeur")
            ax_pred.legend()

            plt.tight_layout()
            plt.show()

        return cost_history, self.weights
    
    def coefficients_fourier(self, linespace=np.linspace(-6, 6), num_points=1024):

        """
        Méthode de calcul des coefficients de Fourier du modèle quantique à partir d'un intervalle donné.

        - **linespace** : Intervalle sur lequel la fonction est évaluée.
        - **num_points** : Nombre de points d'échantillonnage pour l'analyse de Fourier.
        
        **retourne** : Fréquences et coefficients de la transformation de Fourier rapide (FFT).
        """


        # On définit la variable x sur l'espace de recherche donné
        x = linespace

        # On évalue le modèle sur cet espace pour obtenir l'approximation de la série de Fourier
        y = self.forward(x)
        
        # On applique la transformation de Fourier rapide (FFT) et calcule les fréquences correspondantes
        coeffs = np.fft.fft(y) / num_points
        freqs = np.fft.fftfreq(num_points, d=(x[1] - x[0]))

        # On retourne les fréquences et les coefficients de Fourier
        return freqs, coeffs
    
def approximate(
        function, 
        circuit, 
        linespace, 
        number_points,
        gamma,    
        steps,        
        learning_rate,
        plot = False
    ):
    """
    Fonction qui génère un modèle permettant l'approximation d'une fonction à partir d'un circuit donné.

    - **function** : Fonction cible à approximer.
    - **circuit** : Circuit quantique utilisé pour modéliser la fonction.
    - **linespace** : Intervalle sur lequel la fonction est évaluée.
    - **number_points** : Nombre de points utilisés pour la discrétisation de la fonction.
    - **gamma** : Paramètre influençant l'optimisation du modèle.
    - **steps** : Nombre d'itérations pour l'entraînement du modèle.
    - **learning_rate** : Taux d'apprentissage de l'optimisation.
    - **plot** : Indique si l'évolution des approximations doit être affichée graphiquement.
    """

    model = quantum_model(circuit, gamma)
    model.train_function(function, linespace=linespace, number_points=number_points,
                          steps=steps, learning_rate=learning_rate, batch_size=25, plot=plot)
    
def display_coefficients_fourier(model, num_display, linspace=np.linspace(-6, 6, 1024), title=""):
    """
    Fonction qui met en forme le calcul des coefficients de Fourier avec un affichage graphique.

    - **model** : Modèle utilisé pour générer les coefficients de Fourier.
    - **num_display** : Nombre de coefficients à afficher.
    - **linspace** : Intervalle de valeurs pour l'échantillonnage.
    - **title** : Titre du graphique affiché.
    """
    # On calcule les coefficients et les fréquences
    freqs, coeffs = model.coefficients_fourier(linspace)
    
    # On prépare l'affichage
    fig, axes = plt.subplots(1, num_display, figsize=(2 * num_display, 4), sharex=True, sharey=True)
    
    for col in range(num_display):
        ax = axes[col]
        c = coeffs[col]

        color = 'gray' if round(c.real , 1) == 0.0 and round(c.imag , 1) == 0.0 else 'blue'
        
        # on affiche les coefficients
        ax.scatter(c.real, c.imag, s=50, marker='o', facecolors='none', edgecolors=color)
        ax.set_xlim(-1, 1)
        ax.set_ylim(-1, 1)
        ax.set_aspect('equal')
        ax.set_xticks(np.linspace(-1, 1, 5))  
        ax.set_yticks(np.linspace(-1, 1, 5))  
        ax.grid(True, linestyle="--", alpha=0.6)  
        ax.set_title(f"C{col}", fontsize=12)
        
        freq_display = freqs[col]
        ax.text(0.05, 0.9, f"f = {freq_display:.2f}", transform=ax.transAxes,
                fontsize=10, color='green', 
                bbox=dict(facecolor='white', alpha=0.5, edgecolor='none'))
    
    if title:
        fig.suptitle(title, fontsize=16)
    
    plt.tight_layout()
    plt.show()
    


# On définit G(X) 

quantum_circuit.add_door("G", "RX(v)")

# On définit S(X)

quantum_circuit.add_door("S", "G(v)")

# On définit W(theta)

quantum_circuit.add_door("W", "RZ(v)-RY(v)-RZ(v)")

quantum_circuit.add_door("L", "W(v,v,v)-S(v)")
