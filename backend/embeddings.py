
from langchain_huggingface import HuggingFaceEmbeddings
from backend.ingestion import load_pdf, create_chunks


def get_embedding_model():

    model = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2"
    )

    return model


if __name__ == "__main__":

    documents = load_pdf("documents/sample.pdf")

    chunks = create_chunks(documents)

    model = get_embedding_model()

    texts = [chunk.page_content for chunk in chunks]

    vectors = model.embed_documents(texts)

    print("Total chunks:", len(chunks))
    print("Total vectors:", len(vectors))
    print("Vector dimensions:", len(vectors[0]))
    print("First 10 values:", vectors[0][:10])
