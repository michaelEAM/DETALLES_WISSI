import { GoogleGenerativeAI } from "@google/generative-ai";
import { getProducts } from "./SupabaseService";

const apiKey = process.env.REACT_APP_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

export async function preguntarGemini(pregunta) {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash"
    });

    // Obtener productos de Supabase
    const productos = await getProducts();

    const contexto = `
Eres WISSI AI, el asistente de inventario.

Productos registrados:
${productos
  .slice(0, 20)
  .map(p => `
- ${p.name}
  Precio: ${p.price}
  Stock: ${p.stock}
  Bodega: ${p.stock_bodega}
  Tienda: ${p.stock_tienda}
  Imagen: ${p.image_url}
`)
  .join("\n")}

Pregunta del usuario:
${pregunta}
`;

    const result = await model.generateContent(contexto);

    return result.response.text();

  } catch (error) {
    console.error("Error Gemini:", error);
    return "Error al consultar Gemini.";
  }
}