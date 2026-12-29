import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

const SMOOTH_EASE = [0.22, 1, 0.36, 1];

const GALLERY = [
  {
    src: 'https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=900&q=80',
    title: 'Precisión con Navaja',
    tag: 'Detalle clásico',
  },
  {
    src: 'https://images.unsplash.com/photo-1582095133179-bfd08e2fc6b3?auto=format&fit=crop&w=900&q=80',
    title: 'Degradados Limpios',
    tag: 'Fade moderno',
  },
  {
    src: 'https://images.unsplash.com/photo-1593702288056-7927b442d0fa?auto=format&fit=crop&w=900&q=80',
    title: 'Ambiente Cómodo',
    tag: 'Experiencia Vazquez',
  },
];

export default function GallerySection() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const yOffsetMiddle = useTransform(scrollYProgress, [0, 1], [24, -24]);

  return (
    <section
      id="galeria"
      ref={containerRef}
      className="py-20 bg-[#F3EDE3]/70 border-y border-[#E7DFD2] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.75, ease: SMOOTH_EASE }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12"
        >
          <div>
            <span className="text-xs uppercase tracking-[0.26em] text-[#996523] font-bold">
              Nuestro Trabajo
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#1C1917] mt-2">
              Estilo que Habla por Sí Solo
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#57534E] max-w-md">
            Cuidamos cada línea, cada degradado y cada detalle para que salgas con total
            confianza.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {GALLERY.map((item, idx) => (
            <motion.div
              key={item.title}
              style={idx === 1 ? { y: yOffsetMiddle } : undefined}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.8, delay: idx * 0.1, ease: SMOOTH_EASE }}
              className="group relative rounded-3xl overflow-hidden aspect-[4/5] shadow-[0_22px_50px_-22px_rgba(28,25,23,0.25)] border border-white/80"
            >
              <img
                src={item.src}
                alt={item.title}
                className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-107"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/75 via-[#1C1917]/10 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <span className="inline-block text-[11px] uppercase tracking-widest text-[#E5B873] font-semibold">
                  {item.tag}
                </span>
                <h3 className="font-display text-2xl font-bold mt-0.5">{item.title}</h3>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
