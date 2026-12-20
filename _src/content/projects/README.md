# Projetos

Um ficheiro `.json` por projeto. Só entram factos reais. Este repositório é público: não guardar aqui rascunhos confidenciais.

| Campo | Obrigatório | Notas |
| --- | --- | --- |
| `published` | sim | Só `true` aparece no site |
| `slug` | sim | Letras minúsculas, números e hífenes |
| `type` | sim | `project`, `application` ou `case-study` |
| `title`, `summary`, `context`, `work` | sim | Objeto com `fr`, `pt` e `en`. `context` e `work` aceitam uma lista de parágrafos |
| `verified` | sim | `{ "by": "quem confirmou", "date": "AAAA-MM-DD" }`. Não é mostrado |
| `rightsConfirmed` | sim | `true` só com o direito de mostrar o projeto. Trabalho feito para um empregador ou terceiro exige a autorização dele |
| `result` | não | Três idiomas. Só resultados que se possam demonstrar |
| `year`, `technologies`, `link` | não | `link` em https |
| `images` | não | Lista de capturas reais. A primeira é a capa. Cada uma: `{ "src": "/assets/projetos/nome-1.webp", "width": 1600, "height": 1000, "alt": {...}, "caption": {...} }` |
| `imagesReviewed` | com `images` | `true` depois de confirmar que não mostram dados pessoais, de clientes ou de terceiros |

O gerador recusa projetos incompletos, sem verificação ou sem autorização.

Capturas: guardar em `assets/projetos/`, em WebP, com cerca de 1600 px de largura. Sem molduras de computador nem sombras.
