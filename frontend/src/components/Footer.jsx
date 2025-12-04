import React from 'react'
import { assets } from '../assets/assets'

const Footer = () => {
  return (
    <div className='md:mx-10'>
      <div className='flex flex-col sm:grid grid-cols-[3fr_1fr_1fr] gap-14 my-10  mt-40 text-sm'>

        <div>
          <img className='mb-5 w-40' src={assets.logo} alt="" />
          <p className='w-full md:w-2/3 text-gray-600 leading-6'>California State University Channel Islands (CSUCI) is a public university located in Camarillo, California. Established in 2002 as part of the California State University system, it is known for its small class sizes, personalized learning environment, and scenic campus surrounded by mountains and close to the Pacific Ocean. Popular programs include business, computer science, nursing, psychology, and biology. The university’s motto, “Learning for a lifetime,” reflects its commitment to collaboration, diversity, and innovation in education.</p>
        </div>

        <div>
          <p className='text-xl font-medium mb-5'>COMPANY</p>
          <ul className='flex flex-col gap-2 text-gray-600'>
            <li>Home</li>
            <li>About us</li>
            <li>Delivery</li>
            <li>Privacy policy</li>
          </ul>
        </div>

        <div>
          <p className='text-xl font-medium mb-5'>GET IN TOUCH</p>
          <ul className='flex flex-col gap-2 text-gray-600'>
            <li>+18057445183</li>
            <li>kumar.jha188@myci.csuci.edu</li>
          </ul>
        </div>

      </div>

      <div>
        <hr />
        <p className='py-5 text-sm text-center'>Copyright 2025 @ CSUCI-HMS.com - All Right Reserved.</p>
      </div>

    </div>
  )
}

export default Footer
