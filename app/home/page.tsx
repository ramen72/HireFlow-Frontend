import { memo } from 'react';
 import { Hero } from '@/components/home/hero';
import { Newsletter } from '@/components/home/newsletter';
import { FadeIn } from '@/components/home/fade-in';
import { Faq } from '@/components/home/faq';
import { Sliders } from 'lucide-react';
import { BannerSlider } from '@/components/home/slider';
import { PromoBanner } from '@/components/home/banners';
import { StatsCounter } from "@/components/home/stats-counter";
import { TrustedMarquee } from "@/components/home/trusted-marquee";
import { BrowseCategories } from '@/components/home/browse-categories';
import { HowItWorks } from '@/components/home/howItWorks';


const home = () => {
  return (
    <div>
     <Hero></Hero>
     <BrowseCategories />
     <StatsCounter></StatsCounter>
     <HowItWorks />
     <TrustedMarquee></TrustedMarquee>
     {/* <BannerSlider></BannerSlider> */}
     {/* <FadeIn children={undefined}></FadeIn>  */}
     <Faq></Faq>
     <Newsletter></Newsletter>
     
     
      
      {/* <PromoBanner></PromoBanner> */}
     
    </div>
  );
};

export default memo(home);