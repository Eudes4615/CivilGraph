## AI use disclosure

I used both ChatGPT and Manus during the development of CivilGraph. ChatGPT helped me understand parts of the existing codebase and also assisted with writing and modifying some application code; its contribution was not limited to code explanations. AI-assisted suggestions and code were incorporated into the implementation.

Manus was used to inspect the repository and help prepare the installation and setup documentation, create and expand the reproducible Relate demo graph and its illustrative ratings, research multi-criteria decision analysis, and implement the `MultiCriteriaEvaluation` feature. Manus also assisted with the weighted-sum scoring logic, its interface, API handling for graph scores, and related tests. Manus researched public technical guidance for repair options, recorded source provenance and context in the graph, and prepared a cited repair-reference document. The documented methods retain their stated application limits; they do not validate the demo ratings or provide project-specific engineering advice.

The application does not call ChatGPT, Manus, or another generative AI model at runtime. The multi-criteria rankings are produced by deterministic code from user-adjustable weights and scores stored in the demo graph. The demo scores and knowledge-graph associations are synthetic illustrations, not expert-validated engineering data or repair recommendations.

I remain responsible for the project, including checking and adapting AI-assisted material, testing the submitted software, and deciding what to include in the final submission.
