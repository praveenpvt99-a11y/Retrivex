import os
import json

from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

load_dotenv()


def decompose_query(question):

    llm = ChatGoogleGenerativeAI(
        model=os.getenv(
            "GEMINI_MODEL",
            "gemini-3.5-flash-lite"
        )
    )

    prompt = f"""
    You are a query decomposition assistant
    for a RAG system.

    Analyze the user's question.

    Rules:
    1. If the question is simple, return it unchanged.
    2. If it contains multiple information needs,
       divide it into independent search queries.
    3. Preserve the original meaning.
    4. Generate only the necessary subqueries.
   Do not omit any part of the user's question.
    5. Do not answer the question.
    6. Return only a JSON array of strings.

    Question:
    {question}
    """

    try:

        response = llm.invoke(prompt)

        text = response.text.strip()

        text = text.removeprefix("```json")
        text = text.removeprefix("```")
        text = text.removesuffix("```")

        queries = json.loads(text.strip())

        if (
            isinstance(queries, list)
            and queries
            and all(
                isinstance(q, str) and q.strip()
                for q in queries
            )
        ):

            return queries

    except Exception as error:

        print(f"Query decomposition failed: {error}")

    return [question]


if __name__ == "__main__":

    question = input("Enter your question: ")

    queries = decompose_query(question)

    print("\nGenerated subqueries:")

    for i, query in enumerate(queries, start=1):

        print(f"{i}. {query}")