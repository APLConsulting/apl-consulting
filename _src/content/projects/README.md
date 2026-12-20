# Projetos

Um ficheiro `.json` por projeto. Só entram factos reais. Este repositório é público: não guardar aqui rascunhos confidenciais.

| Campo | Obrigatório | Notas |
| --- | --- | --- |
| `published` | sim | Só `true` aparece no site |
| `slug` | sim | Letras minúsculas, números e hífenes |
| `type` | sim | `client`, `application` ou `case-study` |
| `title`, `summary`, `context`, `work` | sim | Objeto com `fr`, `pt` e `en`. `context` e `work` aceitam uma lista de parágrafos |
| `verified` | sim | `{ "by": "quem confirmou", "date": "AAAA-MM-DD" }`. Não é mostrado |
| `clientApproval` | para `client` e `case-study` | `true` só com autorização do cliente |
| `result` | não | Três idiomas. Só resultados que se possam demonstrar |
| `clientName`, `year`, `technologies`, `link` | não | `link` em https |
| `image` | não | `{ "src": "/assets/...", "width": 0, "height": 0, "alt": { "fr": "", "pt": "", "en": "" } }` |

O gerador recusa projetos incompletos, sem verificação ou sem autorização.
