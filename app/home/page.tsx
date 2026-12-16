import { memo } from 'react';
 import { Hero } from '@/components/home/hero';
import { Newsletter } from '@/components/home/newsletter';
import { FadeIn } from '@/components/home/fade-in';
import { Faq } from '@/components/home/faq';
import { Sliders } from 'lucide-react';
import { BannerSlider } from '@/components/home/slider';
import { PromoBanner } from '@/components/home/banners';

const home = () => {
  return (
    <div>
     <Hero></Hero>
     {/* <BannerSlider></BannerSlider> */}
     {/* <FadeIn children={undefined}></FadeIn>  */}
     <Faq></Faq>
     <Newsletter></Newsletter>
     
      
      {/* <PromoBanner></PromoBanner> */}
     
    </div>
  );
};

export default memo(home);