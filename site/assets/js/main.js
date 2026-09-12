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

    /**validate contact form — local-only, no backend call**/
    $("#contact-form").on("submit", function (e) {
        e.preventDefault();
        var $result = $("#contact-result");
        var nameVal    = $.trim($("#contact_name").val());
        var emailVal   = $.trim($("#contact_email").val());
        var messageVal = $.trim($("#contact_message").val());
        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        if (!nameVal) {
            $result.html('<p class="text-white mt-2">❌ 请输入您的姓名。</p>');
            return;
        }
        if (!emailVal) {
            $result.html('<p class="text-white mt-2">❌ 请输入您的邮箱地址。</p>');
            return;
        }
        if (!emailRegex.test(emailVal)) {
            $result.html('<p class="text-white mt-2">❌ 邮箱格式不正确，请检查后重新输入（例如：example@gmail.com）。</p>');
            return;
        }
        if (!messageVal) {
            $result.html('<p class="text-white mt-2">❌ 请输入您的留言内容。</p>');
            return;
        }

        // 全部验证通过 — 显示成功提示，不发送后端请求
        $("#contact-form")[0].reset();
        $result.html('<p class="text-white mt-2">✅ 我们已收到您的请求，处理时效 24 小时。如需立刻回复，请联系<button class="btn btn-link p-0 align-baseline" style="text-decoration:underline;color:#FFD700;background:none!important;box-shadow:none;" onmouseover="this.style.background=\'none\'" onclick="$crisp.push([\'do\',\'chat:open\'])">在线客服</button>。</p>');
    });

    /**validate mc form — local-only, no backend call**/
    $("#mc-form").on("submit", function (e) {
        e.preventDefault();
        var emailVal = $.trim($(this).find('[name="mc_email"]').val());
        var $result = $("#mc-result");

        if (!emailVal) {
            $result.html('<p class="text-white mt-2">❌ 请输入您的邮箱地址。</p>');
            return;
        }

        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailRegex.test(emailVal)) {
            $result.html('<p class="text-white mt-2">❌ 邮箱格式不正确，请检查后重新输入（例如：example@gmail.com）。</p>');
            return;
        }

        // 格式正确 — 显示成功提示，不发送后端请求
        $("#mc-form")[0].reset();
        $result.html('<p class="text-white mt-2">✅ 我们已收到您的请求，处理时效 24 小时。如需立刻回复，请联系<button class="btn btn-link p-0 align-baseline" style="text-decoration:underline;color:#FFD700;background:none!important;box-shadow:none;" onmouseover="this.style.background=\'none\'" onclick="$crisp.push([\'do\',\'chat:open\'])">在线客服</button>。</p>');
    });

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
