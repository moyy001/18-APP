(function ($) {
    "use strict";
    /**swiper slider **/
    var swiper = new Swiper('.swiper-container', {
        effect: 'coverflow',
        loop: true,
        centeredSlides: true,
        slidesPerView: 2,
        initialSlide: 1,
        disableAutoResize: false,
        keyboardControl: true,
        mousewheelControl: true,
        lazyLoading: true,
        preventClicks: true,
        preventClicksPropagation: true,
        coverflow: {
            rotate: 0,
            stretch: 0,
            depth: 300,
            modifier: 2,
            slideShadows: true
        }
    });
    /**owlCarousel slider **/
    $('.mobile-slider').owlCarousel({
        loop: true,
        margin: 30,
        responsiveClass: true,
        responsive: {
            0: {
                items: 1,
                nav: true
            },
            600: {
                items: 2,
                nav: false,
                loop: false
            },
            1000: {
                items: 3,
                nav: false,
                loop: false
            }
        }
    });
    $('.app-screenshots').owlCarousel({
        loop: true,
        margin: 0,
        responsiveClass: true,
        responsive: {
            0: {
                items: 1,
                nav: true
            },
            600: {
                items: 2,
                nav: false,
                loop: false
            },
            1000: {
                items: 4,
                nav: false,
                loop: false
            }
        }
    });
    $('.blog-slider').owlCarousel({
        loop: true,
        margin: 30,
        responsiveClass: true,
        responsive: {
            0: {
                items: 1,
                nav: true
            },
            600: {
                items: 2,
                nav: true,
                loop: false
            },
            1000: {
                items: 3,
                nav: true,
                loop: true
            }
        }
    });
    $(".owl-carousel").owlCarousel({
        items: 1,
        margin: 0,
        stagePadding: 0,
        smartSpeed: 450
    });

    /**tooltip & popovers **/
    $('[data-toggle="tooltip"]').tooltip();
    $('[data-toggle="popover"]').popover();

    /**video modal**/
    $('.video-popup').magnificPopup({
        type: 'iframe'

    });
    /**stellar**/
    $.stellar({
        horizontalScrolling: false,
        verticalOffset: 0
    });
    /**counter**/
    $('.counter').counterUp({
        delay: 50,
        time: 5000
    });
	
    $('.navbar-toggler').on('click', function () {
        $(this).toggleClass('open');
    });
	$('#navbarCollapse').on('show.bs.offcanvas', function (e) {
		$('.navbar-toggler').addClass('open');
		$('body').css('width', $(window).innerWidth()+'px');
	});
	$('#navbarCollapse').on('hide.bs.offcanvas', function (e) {
		$('.navbar-toggler').removeClass('open');
		$('body').css('overflow', 'auto'); 
		$('body').css('width', 'auto');
		$('body').css('width', '');
		
	})
   $(window).on('resize', function () {
	   $('body').css('width', '');
   });
    $('.zero-scrolltop').on('click', function () {
        $('html, body').animate({scrollTop: 0}, 800);
        return false;
    });

    /**auto close navbar-collapse on click a**/
    $('[data-scroll]').on('click', function () {
        $('.navbar-toggler:visible').click();
    });
    /**navbar sticky **/
    $(window).on('scroll', function () {
        var winTop = $(window).scrollTop();
        if (winTop >= 100) {
            $(".navbar-sticky").addClass("sticky-active");
        } else {
            $(".navbar-sticky").removeClass("sticky-active");
        }
        //back to top
        if ($(this).scrollTop() > 500) {
            $('.zero-scrolltop').fadeIn();
        } else {
            $('.zero-scrolltop').fadeOut();
        }

    });
    /**preloader: release at DOM ready so third-party chat cannot block first paint **/
    $(function () {
        $('#preloader').addClass('d-none');
    });

    // Contact and newsletter submission is handled by cloudflare-forms.js.

    /**animation**/
    window.wow = new WOW(
            {
                boxClass: 'wow',
                animateClass: 'animated',
                offset: 0,
                mobile: false,
                live: false
            }
    );
    window.wow.init();

    /**smooth scroll**/
    var scroll = new SmoothScroll('[data-scroll]', {
        // Selectors
        ignore: '[data-scroll-ignore]', // Selector for links to ignore (must be a valid CSS selector)
        header: '.navbar', // Selector for fixed headers (must be a valid CSS selector)
        // Speed & Easing
        speed: 500, // Integer. How fast to complete the scroll in milliseconds
        offset: 0, // Integer or Function returning an integer. How far to offset the scrolling anchor location in pixels
        easing: 'easeInOutCubic', // Easing pattern to use
        customEasing: function (time) {
        }, // Function. Custom easing pattern

        // Callback API
        before: function () {
        }, // Callback to run before scroll
        after: function () {
        } // Callback to run after scroll
    });
}(jQuery));
