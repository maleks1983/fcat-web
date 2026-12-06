package com.api.fcat.config; // the fcat backend's config package

import java.io.IOException;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves the fcat-web build (copied into src/main/resources/static/) and returns index.html
 * for client-side routes such as /orders or /admin/users, so a page reload or a shared link
 * works. Real files (/assets/*.js, /favicon.svg) are served as they are.
 *
 * Controllers (/api/**) are matched before this handler, so they are not affected. Unknown
 * /api/ and /uploads/ paths still return 404 instead of the HTML page. A more specific
 * resource handler for /uploads/** elsewhere in the backend also keeps working.
 */
@Configuration
public class SpaWebConfig implements WebMvcConfigurer {

    private static final Resource INDEX = new ClassPathResource("static/index.html");

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/")
                .resourceChain(true)
                .addResolver(new PathResourceResolver() {
                    @Override
                    protected Resource getResource(String path, Resource location) throws IOException {
                        Resource file = location.createRelative(path);
                        if (file.exists() && file.isReadable()) {
                            return file;
                        }
                        if (path.startsWith("api/") || path.startsWith("uploads/")
                                || path.startsWith("assets/")) {
                            return null; // 404, not the HTML page
                        }
                        return INDEX.exists() ? INDEX : null;
                    }
                });
    }
}
