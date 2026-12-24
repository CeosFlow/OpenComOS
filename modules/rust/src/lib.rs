pub fn service_name() -> &'static str {
    "cofactory-inference"
}

#[cfg(test)]
mod tests {
    use super::service_name;

    #[test]
    fn returns_service_name() {
        assert_eq!(service_name(), "cofactory-inference");
    }
}
