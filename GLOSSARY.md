# localChat

localChat is a college demonstration of an AI assistant intended for people with limited internet access and little technical experience. It explores whether a small language model running on a phone can provide useful offline help in English and Kannada.

## Product concepts

**On-device assistant**:
An AI assistant whose model processes user queries on the user's phone.
_Avoid_: Cloud assistant

**Offline use**:
Using the assistant to ask questions and receive responses without an internet connection. The intended demo is to run from an installed APK without relying on the laptop's Metro server; whether this works is being tested.
_Avoid_: Low-connectivity mode

**Unknown-answer fallback**:
A response that tells the user the model is not sure when it cannot answer a query.
_Avoid_: Search-term fallback
