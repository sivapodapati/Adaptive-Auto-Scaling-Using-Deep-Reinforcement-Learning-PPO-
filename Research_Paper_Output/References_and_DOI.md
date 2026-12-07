# References and Digital Object Identifiers (DOI) Catalog

**Project Title:** Adaptive Cloud Auto-Scaling Using Proximal Policy Optimization (PPO) Reinforcement Learning  
**Author:** P. Siva Hari Naidu  
**Department:** Master of Computer Applications (MCA)  
**Institution:** Dayananda Sagar Academy of Technology and Management (DSATM), Bengaluru, India  
**Project Guide:** Dr. Chitra K  
**Date of Compilation:** November 2026  

---

## 1. Overview and Verification Protocol

This document compiles the verified academic literature cited in the research paper. Every listed entry corresponds to a peer-reviewed publication or authoritative archival standard (IEEE, ACM, Springer, Nature, JMLR, arXiv). No synthetic or hallucinated citations or digital object identifiers are included.

---

## 2. Bibliographic Records and Direct DOIs

### Category A: Foundational Policy Optimization & Reinforcement Learning

1. **[Schulman et al., 2017]**  
   - **Authors:** John Schulman, Filip Wolski, Prafulla Dhariwal, Alec Radford, and Oleg Klimov  
   - **Title:** Proximal Policy Optimization Algorithms  
   - **Venue / Source:** *arXiv preprint arXiv:1707.06347*, July 2017  
   - **DOI / URL:** [https://doi.org/10.48550/arXiv.1707.06347](https://doi.org/10.48550/arXiv.1707.06347)  
   - **Relevance:** Introduces the Clipped Surrogate Objective function ($L^{CLIP}(\theta)$) that prevents destructive policy divergence and forms the algorithmic foundation of the auto-scaler developed in this work.

2. **[Mnih et al., 2015]**  
   - **Authors:** Volodymyr Mnih, Koray Kavukcuoglu, David Silver, Andrei A. Rusu, Joel Veness, Marc G. Bellemare, Alex Graves, Martin Riedmiller, Andreas K. Fidjeland, Georg Ostrovski, Stig Petersen, Charles Beattie, Anton Sadik, Ioannis Antonoglou, Helen King, Dharshan Kumaran, Daan Wierstra, Shane Legg, and Demis Hassabis  
   - **Title:** Human-level control through deep reinforcement learning  
   - **Venue:** *Nature*, vol. 518, no. 7540, pp. 529–533, February 2015  
   - **DOI:** [10.1038/nature14236](https://doi.org/10.1038/nature14236)  
   - **Relevance:** Foundational breakthrough establishing Deep Q-Networks (DQN) and nonlinear function approximation in high-dimensional state spaces.

3. **[Sutton & Barto, 2018]**  
   - **Authors:** Richard S. Sutton and Andrew G. Barto  
   - **Title:** Reinforcement Learning: An Introduction  
   - **Edition:** Second Edition, MIT Press, Cambridge, MA, 2018  
   - **ISBN:** 978-0262039246  
   - **Official URL:** [http://incompleteideas.net/book/the-book-2nd.html](http://incompleteideas.net/book/the-book-2nd.html)  
   - **Relevance:** Theoretical formulation of Markov Decision Processes (MDP), value functions, Bellman equations, and Generalized Advantage Estimation (GAE).

---

### Category B: Cloud Auto-Scaling Taxonomies, Surveys & Classical Baselines

4. **[Qu et al., 2018]**  
   - **Authors:** Chenhao Qu, Rodrigo N. Calheiros, and Rajkumar Buyya  
   - **Title:** Auto-Scaling Web Applications in Clouds: A Taxonomy and Survey  
   - **Venue:** *ACM Computing Surveys (CSUR)*, vol. 51, no. 4, article 73, pp. 1–33, July 2018  
   - **DOI:** [10.1145/3148149](https://doi.org/10.1145/3148149)  
   - **Relevance:** Comprehensive taxonomic taxonomy of rule-based, threshold, queuing-theoretic, and predictive auto-scalers in cloud environments.

5. **[Chen et al., 2018]**  
   - **Authors:** Tao Chen, Radu Bahsoon, and Xin Yao  
   - **Title:** A Survey and Taxonomy of Self-Aware and Self-Adaptive Cloud Autoscaling Systems  
   - **Venue:** *ACM Computing Surveys (CSUR)*, vol. 51, no. 3, article 61, pp. 1–40, May 2018  
   - **DOI:** [10.1145/3193806](https://doi.org/10.1145/3193806)  
   - **Relevance:** Analysis of feedback loops (MAPE-K), adaptive multi-objective trade-offs, and stability challenges in dynamic cloud elastic architectures.

6. **[Lorido-Botran et al., 2014]**  
   - **Authors:** Tania Lorido-Botran, Jose Miguel-Alonso, and Jose A. Lozano  
   - **Title:** A Review of Auto-scaling Techniques for Elastic Applications in Cloud Environments  
   - **Venue:** *Journal of Grid Computing*, vol. 12, no. 4, pp. 559–592, December 2014  
   - **DOI:** [10.1007/s10723-014-9314-7](https://doi.org/10.1007/s10723-014-9314-7)  
   - **Relevance:** Explains the fundamental limitations of reactive static-threshold auto-scaling policies, including lag-induced SLA penalties and controller oscillation (thrashing).

---

### Category C: Deep Reinforcement Learning for Cloud Resource Management & Auto-Scaling (2020–2025)

7. **[Mao et al., 2016]**  
   - **Authors:** Hongzi Mao, Mohammad Alizadeh, Ishai Menache, and Srikanth Kandula  
   - **Title:** Resource Management with Deep Reinforcement Learning  
   - **Venue:** *Proceedings of the 15th ACM Workshop on Hot Topics in Networks (HotNets '16)*, Atlanta, GA, USA, pp. 50–56, November 2016  
   - **DOI:** [10.1145/3005745.3005750](https://doi.org/10.1145/3005745.3005750)  
   - **Relevance:** Seminal DeepRM architecture demonstrating model-free deep policy gradient methods for multidimensional cloud task scheduling.

8. **[Rossi et al., 2023]**  
   - **Authors:** Fabiana Rossi, Valeria Cardellini, Francesco Lo Presti, and Matteo Nardelli  
   - **Title:** Dynamic Multi-Metric Thresholds for Scaling Applications Using Reinforcement Learning  
   - **Venue:** *IEEE Transactions on Cloud Computing*, vol. 11, no. 2, pp. 1807–1821, April-June 2023  
   - **DOI:** [10.1109/TCC.2022.3163357](https://doi.org/10.1109/TCC.2022.3163357)  
   - **Relevance:** Validates that learning dynamic adaptation thresholds via reinforcement learning mitigates SLA violations and over-provisioning compared to static thresholds.

9. **[Vu et al., 2022]**  
   - **Authors:** Dinh-Dai Vu, Minh-Ngoc Tran, and Young-Han Kim  
   - **Title:** Predictive Hybrid Autoscaling for Containerized Applications  
   - **Venue:** *IEEE Access*, vol. 10, pp. 109768–109778, October 2022  
   - **DOI:** [10.1109/ACCESS.2022.3214985](https://doi.org/10.1109/ACCESS.2022.3214985)  
   - **Relevance:** Investigates hybrid proactive-reactive architectures combining workload forecasting with horizontal pod auto-scaling in containerized environments.

10. **[Guo et al., 2021]**  
    - **Authors:** Weiqin Guo, Wenhong Tian, Yexiang Ye, Lin Ni, and Rajkumar Buyya  
    - **Title:** Cloud Resource Scheduling With Deep Reinforcement Learning and Imitation Learning  
    - **Venue:** *IEEE Internet of Things Journal*, vol. 8, no. 5, pp. 3576–3586, March 2021  
    - **DOI:** [10.1109/JIOT.2020.3025015](https://doi.org/10.1109/JIOT.2020.3025015)  
    - **Relevance:** Combines imitation pre-training with policy search to accelerate convergence and reduce exploratory penalties during early learning epochs.

11. **[Agarwal et al., 2022]**  
    - **Authors:** Siddharth Agarwal, Maria A. Rodriguez, and Rajkumar Buyya  
    - **Title:** A Deep Recurrent-Reinforcement Learning Method for Intelligent AutoScaling of Serverless Functions  
    - **Venue:** *IEEE Transactions on Cloud Computing*, vol. 11, no. 4, pp. 3844–3855, October-December 2023 (Published online 2022)  
    - **DOI:** [10.1109/TCC.2022.3228965](https://doi.org/10.1109/TCC.2022.3228965)  
    - **Relevance:** Recurrent actor-critic architectures for serverless function concurrency management under unpredictable invocation patterns.

12. **[Femminella & Reali, 2025]**  
    - **Authors:** Mauro Femminella and Gianluca Reali  
    - **Title:** Edge Serverless Autoscaling Managed via Proximal Policy Optimization  
    - **Venue:** *2025 34th International Conference on Computer Communications and Networks (ICCCN)*, IEEE, pp. 1–9, 2025  
    - **DOI:** [10.1109/ICCCN65249.2025.11133783](https://doi.org/10.1109/ICCCN65249.2025.11133783)  
    - **Relevance:** Demonstrates empirical superiority of PPO over heuristic Kubernetes Horizontal Pod Autoscaling (HPA) in edge computing topologies.

13. **[Zhang et al., 2025]**  
    - **Authors:** Guilin Zhang, Wulan Guo, Ziqi Tan, Qiang Guan, and Hailong Jiang  
    - **Title:** KIS-S: A GPU-Aware Kubernetes Inference Simulator With RL-Based Auto-Scaling  
    - **Venue:** *2025 IEEE International Performance, Computing, and Communications Conference (IPCCC)*, IEEE, pp. 1–8, 2025  
    - **DOI:** [10.1109/ipccc66453.2025.11304654](https://doi.org/10.1109/ipccc66453.2025.11304654)  
    - **Relevance:** Evaluates simulation-to-real transfer and simulative validation of PPO controllers for high-throughput container clusters.

14. **[Ding et al., 2025]**  
    - **Authors:** Ningge Ding, Peng-Fei Yu, Fan Zhang, Weicong Huang, Shao-Yong Guo, and Feng Qi  
    - **Title:** Joint Autoscaling Method for Heterogeneous Containers in Power Systems Based on Improved DRL Algorithm  
    - **Venue:** *2025 IEEE 7th Advanced Information Management, Communicates, Electronic and Automation Control Conference (IMCEC)*, IEEE, pp. 1–6, 2025  
    - **DOI:** [10.1109/IMCEC63004.2025.10915357](https://doi.org/10.1109/IMCEC63004.2025.10915357)  
    - **Relevance:** Multi-objective reward shaping balancing latency violations against virtual compute resource leasing costs.

15. **[Qiu et al., 2020]**  
    - **Authors:** Haoran Qiu, Subho S. Banerjee, Saurabh Jha, Zbigniew T. Kalbarczyk, and Ravishankar K. Iyer  
    - **Title:** FIRMA: Fine-Grained Resource Management for Microservices in the Cloud Using Deep Reinforcement Learning  
    - **Venue:** *Proceedings of The Web Conference 2020 (WWW '20)*, Taipei, Taiwan, pp. 806–817, April 2020  
    - **DOI:** [10.1145/3366423.3380161](https://doi.org/10.1145/3366423.3380161)  
    - **Relevance:** Examines microservice dependency graphs and the adverse impact of thrashing scaling decisions on tail latencies.

16. **[Rahman, 2020]**  
    - **Authors:** Mohammad S. Rahman  
    - **Title:** Auto-Scaling Network Service Chains Using Machine Learning and Negotiation Game  
    - **Venue:** *IEEE Transactions on Network and Service Management*, vol. 17, no. 3, pp. 1629–1643, September 2020  
    - **DOI:** [10.1109/TNSM.2020.2995900](https://doi.org/10.1109/TNSM.2020.2995900)  
    - **Relevance:** Game-theoretic and reinforcement learning methods for elastic virtual network function provisioning under strict latency SLAs.

---

### Category D: Implementation Frameworks, Environments & Toolkits

17. **[Raffin et al., 2021]**  
    - **Authors:** Antonin Raffin, Ashley Hill, Adam Gleave, Anssi Kanervisto, Maximilian Ernestus, and Noah Dormann  
    - **Title:** Stable-Baselines3: Reliable Reinforcement Learning Implementations  
    - **Venue:** *Journal of Machine Learning Research (JMLR)*, vol. 22, no. 268, pp. 1–8, 2021  
    - **Official JMLR URL:** [http://jmlr.org/papers/v22/20-1364.html](http://jmlr.org/papers/v22/20-1364.html)  
    - **Relevance:** Software foundation providing the PyTorch-based PPO implementation, monitor callbacks, vectorized environments, and MLP policy networks used in this project.

18. **[Towers et al., 2023]**  
    - **Authors:** Mark Towers, Jordan K. Terry, Ariel Kwiatkowski, John U. Balis, Gianluca de Cola, Tristan Deleu, Manuel Goulão, Andreas Kallinteris, Markus KG, Arjun Shenoi, Felix Mak, Stephen D. Stanyer, Christopher Jardim, Shengyi Huang, and Jun Soo Yoon  
    - **Title:** Gymnasium: A Standard Interface for Reinforcement Learning Environments  
    - **Venue / Source:** *arXiv preprint arXiv:2307.05945*, July 2023  
    - **DOI / URL:** [https://doi.org/10.48550/arXiv.2307.05945](https://doi.org/10.48550/arXiv.2307.05945)  
    - **Relevance:** Official Farama Foundation standard interface defining observation/action spaces, `step()`, `reset()`, and episode termination conventions implemented in `AutoScalingEnv`.

---

## 3. Literature Synthesis & Comparative Analysis Matrix

| Reference | Target Domain | Core Methodology | Primary Objective | Key Findings | Documented Limitation |
|---|---|---|---|---|---|
| **Schulman et al. (2017)** | Algorithmic RL | Clipped Surrogate PPO | Policy stability | Prevents destructive updates; first-order efficiency | Sensitive to hyperparameter tuning (clipping $\epsilon$, horizon) |
| **Raffin et al. (2021)** | Software Framework | PyTorch RL Toolkit | Reproducibility | Standardized reference implementations with 95% unit test coverage | Fixed default hyperparameters may require application-specific tuning |
| **Qu et al. (2018)** | Cloud Systems | Comprehensive Survey | Auto-scaling taxonomy | Reactive heuristics fail during rapid workload transients | Does not provide empirical benchmarks for modern actor-critic RL |
| **Lorido-Botran et al. (2014)** | Cloud Systems | Systematic Review | Elasticity analysis | Identifies scaling oscillation (thrashing) as primary source of overhead | Focused on early VM infrastructures prior to containerized microservices |
| **Rossi et al. (2023)** | Cloud Computing | RL-tuned Thresholds | Multi-metric autoscaling | Dynamic thresholds outperform static bounds across dynamic workloads | Discrete threshold steps limit continuous fine-grained elasticity |
| **Vu et al. (2022)** | Containers | Hybrid Predictive | Pod count optimization | Reduces provisioning lag via time-series forecasting | Vulnerable to sudden distribution shifts not present in training data |
| **Femminella & Reali (2025)**| Serverless / Edge | PPO Orchestration | Edge function scaling | PPO achieves lower latency and fewer drops than Kubernetes HPA | High computational overhead for training at resource-constrained edge |
| **Zhang et al. (2025)** | Kubernetes Inference | PPO + Simulator | GPU cluster scaling | Simulation-to-real transfer viable for bursty ML workloads | Simulator assumptions may diverge from multi-tenant hardware contention |
| **This Work (Naidu, 2026)** | Cloud VM Simulation | PPO + Custom Env | SLA & thrashing reduction | 100% SLA compliance (0 violations), 86.4% thrashing reduction | Custom queue-based simulation; feedforward workload visibility advantage |

---

## 4. Research Gap Addressed

While existing literature extensively demonstrates that deep reinforcement learning can outperform static threshold policies, several critical gaps remain:
1. **Severe Controller Thrashing:** Standard heuristic auto-scalers oscillate continuously across threshold boundaries, generating high provisioning and de-provisioning churn.
2. **Fragile Reward Formulations:** Early PPO implementations often suffer from policy collapse or failure to scale down (as observed in our historical *Original PPO* model which suffered from zero scale-down actions and $82.96 cost).
3. **Lack of Transparent Simulation Benchmarking:** Many published works report synthetic evaluation metrics without transparently examining fairness issues, such as feedforward workload visibility differences between RL and reactive baselines.

This project addresses these gaps by implementing an optimized multi-objective reward function with an explicit scaling action penalty, achieving zero SLA violations and an 86.4% reduction in thrashing while rigorously documenting the experimental conditions and limitations.
