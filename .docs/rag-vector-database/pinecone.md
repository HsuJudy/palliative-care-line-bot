1# Import the Pinecone library
2from pinecone import Pinecone
3
4# Initialize a Pinecone client with your API key
5pc = Pinecone(api_key="YOUR_API_KEY")


4assistant = pc.assistant.create_assistant(
5    assistant_name="example-assistant", 
6    instructions="Answer in polite, short sentences. Use American English spelling and vocabulary.", 
7    timeout=30 # Wait 30 seconds for assistant operation to complete.
8)

nstallation

1!pip install --upgrade pinecone

Embed & upsert

1from pinecone import Pinecone
2
3pc = Pinecone(api_key="YOUR_API_KEY")
4
5index_name = "llama-text-embed-v2-index"
6
7index = pc.Index(index_name)
8
9# Because your index is integrated with a hosted embedding model, you provide inputs as text 
10# and Pinecone converts them to dense vectors automatically.
11data = [
12    {"id": "vec1", "text": "Apple is a popular fruit known for its sweetness and crisp texture."},
13    {"id": "vec2", "text": "The tech company Apple is known for its innovative products like the iPhone."},
14    {"id": "vec3", "text": "Many people enjoy eating apples as a healthy snack."},
15    {"id": "vec4", "text": "Apple Inc. has revolutionized the tech industry with its sleek designs and user-friendly interfaces."},
16    {"id": "vec5", "text": "An apple a day keeps the doctor away, as the saying goes."},
17    {"id": "vec6", "text": "Apple Computer Company was founded on April 1, 1976, by Steve Jobs, Steve Wozniak, and Ronald Wayne as a partnership."}
18]
19
20index.upsert_records(
21    namespace="example-namespace",
22    records=data
23)

Query

1# Because your index is integrated with a hosted embedding model, you provide the query as text 
2# and Pinecone converts the query to a dense vector automatically.
3query = "Tell me about the tech company known as Apple."
4
5results = index.search(
6    namespace="example-namespace",
7    query={
8        "inputs": {"text": query},
9        "top_k": 3
10    }
11)
12
13print(results)